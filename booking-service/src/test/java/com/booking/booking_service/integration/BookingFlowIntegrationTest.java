package com.booking.booking_service.integration;

import com.booking.booking_service.TestProperties;
import com.booking.booking_service.entity.Booking;
import com.booking.booking_service.entity.BookingStatus;
import com.booking.booking_service.entity.BookingType;
import com.booking.booking_service.entity.Hotel;
import com.booking.booking_service.entity.Room;
import com.booking.booking_service.repository.BookingRepository;
import com.booking.booking_service.repository.HotelRepository;
import com.booking.booking_service.repository.RoomRepository;
import com.booking.booking_service.service.KafkaProducerService;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import javax.crypto.SecretKey;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Date;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:bookingdb;DB_CLOSE_DELAY=-1;MODE=PostgreSQL",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "spring.jpa.properties.hibernate.dialect=org.hibernate.dialect.H2Dialect",
        "spring.liquibase.enabled=false",
        "spring.kafka.bootstrap-servers=localhost:9092",
        "spring.kafka.listener.auto-startup=false",
        "spring.data.mongodb.host=localhost",
        "spring.data.mongodb.port=27017",
        "spring.data.mongodb.database=booking_test",
        "spring.data.mongodb.authentication-database=admin",
        "spring.data.mongodb.username=test",
        "spring.data.mongodb.password=test",
        "server.port=0",
        "jwt.secret=" + TestProperties.JWT_SECRET,
        "jwt.access-token-expiration=3600000",
        "jwt.refresh-token-expiration=86400000",
        "search.index.path=./build/test-lucene-index-it",
        "booking.hold.duration-minutes=20",
        "booking.hold.max-pending-per-room=1",
        "booking.hold.expiry-check-ms=60000",
})
@AutoConfigureMockMvc
class BookingFlowIntegrationTest {

    @Autowired
    private MockMvc mockMvc;
    @Autowired
    private BookingRepository bookingRepository;
    @Autowired
    private HotelRepository hotelRepository;
    @Autowired
    private RoomRepository roomRepository;

    @Autowired
    private com.booking.booking_service.service.BookingService bookingService;

    @MockitoBean
    private KafkaProducerService kafkaProducerService;
    @MockitoBean
    private com.booking.booking_service.service.TravelAgentClientAccessService travelAgentClientAccessService;

    private SecretKey key;

    @BeforeEach
    void setUp() {
        key = Keys.hmacShaKeyFor(TestProperties.JWT_SECRET.getBytes(StandardCharsets.UTF_8));
        bookingRepository.deleteAll();
        roomRepository.deleteAll();
        hotelRepository.deleteAll();
    }

    private String token(Long userId, String role, Long travelAgentId) {
        var builder = Jwts.builder()
                .subject("user" + userId + "@test.com")
                .claim("userId", userId)
                .claim("role", role)
                .claim("tokenType", "ACCESS")
                .issuedAt(new Date())
                .expiration(new Date(System.currentTimeMillis() + 3600000))
                .signWith(key);
        if (travelAgentId != null) {
            builder.claim("travelAgentId", travelAgentId);
        }
        return builder.compact();
    }

    private String userToken(Long userId) {
        return token(userId, "USER", null);
    }

    private String adminToken() {
        return token(1L, "ADMIN", null);
    }

    private Hotel seedHotel() {
        Hotel hotel = Hotel.builder()
                .name("Grand Hotel")
                .address("1 Main St")
                .city("Paris")
                .country("France")
                .isActive(true)
                .build();
        return hotelRepository.save(hotel);
    }

    private Room seedRoom(Hotel hotel, String roomNumber) {
        Room room = Room.builder()
                .hotel(hotel)
                .roomType("Suite")
                .roomNumber(roomNumber)
                .pricePerNight(BigDecimal.valueOf(100))
                .maxOccupancy(2)
                .isAvailable(true)
                .build();
        return roomRepository.save(room);
    }

    private String hotelBookingJson(String roomNumber, LocalDateTime checkIn, LocalDateTime checkOut) {
        return """
                {
                  "bookingType": "HOTEL",
                  "hotelName": "Grand Hotel",
                  "roomNumber": "%s",
                  "checkInDate": "%s",
                  "checkOutDate": "%s",
                  "price": 600.00,
                  "currency": "USD"
                }
                """.formatted(roomNumber, checkIn, checkOut);
    }

    @Test
    void unauthenticatedRequestIsRejected() throws Exception {
        mockMvc.perform(post("/api/bookings")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(hotelBookingJson("101",
                                LocalDateTime.now().plusDays(1), LocalDateTime.now().plusDays(3))))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void userCreatesAndListsHotelBooking() throws Exception {
        String checkIn = LocalDateTime.now().plusDays(1).toString();
        String checkOut = LocalDateTime.now().plusDays(3).toString();

        mockMvc.perform(post("/api/bookings")
                        .header("Authorization", "Bearer " + userToken(10L))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(hotelBookingJson("101",
                                LocalDateTime.parse(checkIn), LocalDateTime.parse(checkOut))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("RESERVED"))
                .andExpect(jsonPath("$.userId").value(10))
                .andExpect(jsonPath("$.holdExpiresAt").exists());

        assertThat(bookingRepository.count()).isEqualTo(1);

        mockMvc.perform(get("/api/bookings/my-bookings")
                        .header("Authorization", "Bearer " + userToken(10L)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].hotelName").value("Grand Hotel"))
                .andExpect(jsonPath("$[0].roomNumber").value("101"));
    }

    @Test
    void secondOverlappingBookingOnPaidRoomIsRejected() throws Exception {
        LocalDateTime checkIn = LocalDateTime.now().plusDays(1);
        LocalDateTime checkOut = LocalDateTime.now().plusDays(3);

        mockMvc.perform(post("/api/bookings")
                        .header("Authorization", "Bearer " + userToken(10L))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(hotelBookingJson("101", checkIn, checkOut)))
                .andExpect(status().isOk());

        // mark first booking as PAID so it counts as a real conflict
        Booking first = bookingRepository.findAll().get(0);
        first.setStatus(BookingStatus.PAID);
        bookingRepository.save(first);

        // different user -> conflicting paid booking
        mockMvc.perform(post("/api/bookings")
                        .header("Authorization", "Bearer " + userToken(11L))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(hotelBookingJson("101", checkIn, checkOut)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void sameUserCanRebookHeldRoom() throws Exception {
        LocalDateTime checkIn = LocalDateTime.now().plusDays(1);
        LocalDateTime checkOut = LocalDateTime.now().plusDays(3);

        mockMvc.perform(post("/api/bookings")
                        .header("Authorization", "Bearer " + userToken(10L))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(hotelBookingJson("101", checkIn, checkOut)))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/bookings")
                        .header("Authorization", "Bearer " + userToken(10L))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(hotelBookingJson("101", checkIn, checkOut)))
                .andExpect(status().isOk());
    }

    @Test
    void getBookingByIdEnforcesOwnership() throws Exception {
        mockMvc.perform(post("/api/bookings")
                        .header("Authorization", "Bearer " + userToken(10L))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(hotelBookingJson("101",
                                LocalDateTime.now().plusDays(1), LocalDateTime.now().plusDays(3))))
                .andExpect(status().isOk());

        Long id = bookingRepository.findAll().get(0).getId();

        mockMvc.perform(get("/api/bookings/" + id)
                        .header("Authorization", "Bearer " + userToken(10L)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(id));

        mockMvc.perform(get("/api/bookings/" + id)
                        .header("Authorization", "Bearer " + userToken(99L)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void statusUpdateRequiresAdminRole() throws Exception {
        mockMvc.perform(post("/api/bookings")
                        .header("Authorization", "Bearer " + userToken(10L))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(hotelBookingJson("101",
                                LocalDateTime.now().plusDays(1), LocalDateTime.now().plusDays(3))))
                .andExpect(status().isOk());

        Long id = bookingRepository.findAll().get(0).getId();

        mockMvc.perform(put("/api/bookings/" + id + "/status?status=CONFIRMED")
                        .header("Authorization", "Bearer " + userToken(10L)))
                .andExpect(status().isForbidden());

        mockMvc.perform(put("/api/bookings/" + id + "/status?status=CONFIRMED")
                        .header("Authorization", "Bearer " + adminToken()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CONFIRMED"));
    }

    @Test
    void ownerCanCancelBooking() throws Exception {
        mockMvc.perform(post("/api/bookings")
                        .header("Authorization", "Bearer " + userToken(10L))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(hotelBookingJson("101",
                                LocalDateTime.now().plusDays(1), LocalDateTime.now().plusDays(3))))
                .andExpect(status().isOk());

        Long id = bookingRepository.findAll().get(0).getId();

        mockMvc.perform(put("/api/bookings/" + id + "/cancel")
                        .header("Authorization", "Bearer " + userToken(10L)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CANCELLED"));
    }

    @Test
    void internalEndpointRequiresServiceHeaders() throws Exception {
        mockMvc.perform(post("/api/bookings")
                        .header("Authorization", "Bearer " + userToken(10L))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(hotelBookingJson("101",
                                LocalDateTime.now().plusDays(1), LocalDateTime.now().plusDays(3))))
                .andExpect(status().isOk());

        Long id = bookingRepository.findAll().get(0).getId();

        mockMvc.perform(get("/api/bookings/internal/" + id)
                        .header("Authorization", "Bearer " + userToken(10L)))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/bookings/internal/" + id)
                        .header("X-Internal-Call", "true")
                        .header("X-Service-Name", "order-service"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(id));
    }

    @Test
    void adminEndpoints() throws Exception {
        mockMvc.perform(post("/api/bookings")
                        .header("Authorization", "Bearer " + userToken(10L))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(hotelBookingJson("101",
                                LocalDateTime.now().plusDays(1), LocalDateTime.now().plusDays(3))))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/bookings/admin/all")
                        .header("Authorization", "Bearer " + adminToken()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].hotelName").value("Grand Hotel"));

        mockMvc.perform(get("/api/bookings/admin/stats/count-by-status/RESERVED")
                        .header("Authorization", "Bearer " + adminToken()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").value(1));

        mockMvc.perform(get("/api/bookings/admin/all")
                        .header("Authorization", "Bearer " + userToken(10L)))
                .andExpect(status().isForbidden());
    }

    @Test
    void travelAgentCreatesBookingForClient() throws Exception {
        Hotel hotel = seedHotel();
        Room room = seedRoom(hotel, "201");

        String body = """
                {
                  "hotelId": %d,
                  "roomId": %d,
                  "checkInDate": "%s",
                  "checkOutDate": "%s",
                  "numberOfGuests": 2,
                  "clientUserId": 55,
                  "travelerFirstName": "Jane",
                  "travelerLastName": "Doe",
                  "travelerEmail": "jane@example.com",
                  "travelerPhone": "+15551234567"
                }
                """.formatted(hotel.getId(), room.getId(),
                LocalDate.now().plusDays(10), LocalDate.now().plusDays(12));

        String agentToken = token(7L, "TRAVEL_AGENT", 77L);

        mockMvc.perform(post("/api/bookings/travel-agent/create-for-client")
                        .header("Authorization", "Bearer " + agentToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.userId").value(55))
                .andExpect(jsonPath("$.status").value("RESERVED"));

        assertThat(roomRepository.findById(room.getId()).orElseThrow().getIsAvailable()).isFalse();

        mockMvc.perform(get("/api/bookings/travel-agent/my-bookings")
                        .header("Authorization", "Bearer " + agentToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].userId").value(55));

        Long bookingId = bookingRepository.findAll().get(0).getId();
        mockMvc.perform(put("/api/bookings/travel-agent/" + bookingId + "/cancel")
                        .header("Authorization", "Bearer " + agentToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CANCELLED"));
    }

    @Test
    void travelAgentEndpointsRejectRegularUser() throws Exception {
        mockMvc.perform(get("/api/bookings/travel-agent/my-bookings")
                        .header("Authorization", "Bearer " + userToken(10L)))
                .andExpect(status().isForbidden());
    }

    @Test
    void nonHotelBookingSkipsRoomValidation() throws Exception {
        String body = """
                {
                  "bookingType": "FLIGHT",
                  "flightNumber": "SU123",
                  "airline": "Aeroflot",
                  "originCity": "Moscow",
                  "destinationCity": "Paris",
                  "departureDate": "%s",
                  "price": 400.00,
                  "currency": "USD"
                }
                """.formatted(LocalDateTime.now().plusDays(5));

        mockMvc.perform(post("/api/bookings")
                        .header("Authorization", "Bearer " + userToken(10L))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.bookingType").value("FLIGHT"))
                .andExpect(jsonPath("$.status").value("RESERVED"));
    }

    @Test
    void publicHotelEndpointIsOpen() throws Exception {
        seedHotel();
        mockMvc.perform(get("/api/hotels/public"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].name").value("Grand Hotel"));
    }

    @Test
    void expiredHoldIsCancelledBySchedulerLogic() {
        Booking expired = Booking.builder()
                .userId(10L)
                .bookingType(BookingType.HOTEL)
                .status(BookingStatus.RESERVED)
                .bookingDate(LocalDateTime.now())
                .holdExpiresAt(LocalDateTime.now().minusMinutes(1))
                .hotelName("Grand Hotel")
                .roomNumber("101")
                .build();
        bookingRepository.save(expired);

        bookingService.expireOverdueHolds();

        assertThat(bookingRepository.findAll().get(0).getStatus()).isEqualTo(BookingStatus.CANCELLED);
    }
}
