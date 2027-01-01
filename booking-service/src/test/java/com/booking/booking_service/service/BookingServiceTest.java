package com.booking.booking_service.service;

import com.booking.booking_service.dto.BookingResponse;
import com.booking.booking_service.dto.CreateBookingForClientRequest;
import com.booking.booking_service.dto.CreateBookingRequest;
import com.booking.booking_service.entity.Booking;
import com.booking.booking_service.entity.BookingStatus;
import com.booking.booking_service.entity.BookingType;
import com.booking.booking_service.entity.Hotel;
import com.booking.booking_service.entity.Room;
import com.booking.booking_service.repository.BookingRepository;
import com.booking.booking_service.repository.HotelRepository;
import com.booking.booking_service.repository.RoomRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class BookingServiceTest {

    @Mock
    private BookingRepository bookingRepository;
    @Mock
    private RoomRepository roomRepository;
    @Mock
    private HotelRepository hotelRepository;
    @Mock
    private KafkaProducerService kafkaProducerService;
    @Mock
    private TravelAgentClientAccessService travelAgentClientAccessService;

    @InjectMocks
    private BookingService bookingService;

    @BeforeEach
    void setUp() {
        ReflectionTestUtils.setField(bookingService, "holdDurationMinutes", 20L);
        ReflectionTestUtils.setField(bookingService, "maxPendingHoldsPerRoom", 1L);
    }

    private Booking booking(Long id, BookingStatus status) {
        return Booking.builder()
                .id(id)
                .userId(10L)
                .bookingType(BookingType.HOTEL)
                .status(status)
                .bookingDate(LocalDateTime.now())
                .hotelName("Grand Hotel")
                .roomNumber("101")
                .price(BigDecimal.valueOf(300))
                .currency("USD")
                .build();
    }

    private CreateBookingRequest hotelRequest() {
        return CreateBookingRequest.builder()
                .bookingType(BookingType.HOTEL)
                .hotelName("Grand Hotel")
                .roomNumber("101")
                .checkInDate(LocalDateTime.now().plusDays(1))
                .checkOutDate(LocalDateTime.now().plusDays(3))
                .price(BigDecimal.valueOf(600))
                .build();
    }

    @Test
    void createBookingHotelSuccess() {
        when(bookingRepository.findConflictingHotelBookings(anyString(), anyString(), any(), any()))
                .thenReturn(List.of());
        when(bookingRepository.countActiveHotelHolds(anyString(), anyString(), any(), anyLong()))
                .thenReturn(0L);
        when(bookingRepository.save(any(Booking.class))).thenAnswer(inv -> {
            Booking b = inv.getArgument(0);
            b.setId(1L);
            return b;
        });

        BookingResponse response = bookingService.createBooking(hotelRequest(), 10L, "USER", null);

        assertThat(response.getId()).isEqualTo(1L);
        assertThat(response.getStatus()).isEqualTo(BookingStatus.RESERVED);
        assertThat(response.getHoldExpiresAt()).isNotNull();
        verify(kafkaProducerService).sendBookingCreatedEvent(any());
    }

    @Test
    void createBookingTravelAgentUsesClientId() {
        when(bookingRepository.findConflictingHotelBookings(anyString(), anyString(), any(), any()))
                .thenReturn(List.of());
        when(bookingRepository.countActiveHotelHolds(anyString(), anyString(), any(), eq(55L)))
                .thenReturn(0L);
        when(bookingRepository.save(any(Booking.class))).thenAnswer(inv -> {
            Booking b = inv.getArgument(0);
            b.setId(2L);
            return b;
        });

        CreateBookingRequest request = hotelRequest();
        request.setClientId(55L);

        BookingResponse response = bookingService.createBooking(request, 10L, "TRAVEL_AGENT", 77L);

        assertThat(response.getUserId()).isEqualTo(55L);
        assertThat(response.getTravelAgentId()).isEqualTo(77L);
    }

    @Test
    void createBookingHotelMissingRoomInfo() {
        CreateBookingRequest request = hotelRequest();
        request.setRoomNumber(null);

        assertThatThrownBy(() -> bookingService.createBooking(request, 10L, "USER", null))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Room number and hotel name are required");
        verify(bookingRepository, never()).save(any());
    }

    @Test
    void createBookingHotelMissingDates() {
        CreateBookingRequest request = hotelRequest();
        request.setCheckOutDate(null);

        assertThatThrownBy(() -> bookingService.createBooking(request, 10L, "USER", null))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Check-in and check-out dates are required");
    }

    @Test
    void createBookingHotelConflictingBookings() {
        when(bookingRepository.findConflictingHotelBookings(anyString(), anyString(), any(), any()))
                .thenReturn(List.of(booking(9L, BookingStatus.PAID)));

        assertThatThrownBy(() -> bookingService.createBooking(hotelRequest(), 10L, "USER", null))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Room is not available for the selected dates");
    }

    @Test
    void createBookingHotelActiveHoldByAnotherUser() {
        when(bookingRepository.findConflictingHotelBookings(anyString(), anyString(), any(), any()))
                .thenReturn(List.of());
        when(bookingRepository.countActiveHotelHolds(anyString(), anyString(), any(), anyLong()))
                .thenReturn(1L);

        assertThatThrownBy(() -> bookingService.createBooking(hotelRequest(), 10L, "USER", null))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("currently on hold by another user");
    }

    @Test
    void createBookingNonHotelSkipsHotelValidation() {
        CreateBookingRequest request = CreateBookingRequest.builder()
                .bookingType(BookingType.FLIGHT)
                .flightNumber("SU123")
                .departureDate(LocalDateTime.now().plusDays(5))
                .price(BigDecimal.valueOf(400))
                .build();
        when(bookingRepository.save(any(Booking.class))).thenAnswer(inv -> {
            Booking b = inv.getArgument(0);
            b.setId(3L);
            return b;
        });

        BookingResponse response = bookingService.createBooking(request, 10L, "USER", null);

        assertThat(response.getBookingType()).isEqualTo(BookingType.FLIGHT);
        verify(bookingRepository, never()).findConflictingHotelBookings(anyString(), anyString(), any(), any());
        verify(kafkaProducerService).sendBookingCreatedEvent(any());
    }

    @Test
    void getUserBookings() {
        when(bookingRepository.findByUserId(10L)).thenReturn(List.of(booking(1L, BookingStatus.RESERVED)));
        List<BookingResponse> result = bookingService.getUserBookings(10L);
        assertThat(result).hasSize(1);
        assertThat(result.get(0).getId()).isEqualTo(1L);
    }

    @Test
    void getTravelAgentClientBookings() {
        when(bookingRepository.findByTravelAgentId(77L)).thenReturn(List.of(booking(1L, BookingStatus.PAID)));
        assertThat(bookingService.getTravelAgentClientBookings(77L)).hasSize(1);
    }

    @Test
    void getTravelAgentBookings() {
        when(bookingRepository.findByTravelAgentId(77L)).thenReturn(List.of());
        assertThat(bookingService.getTravelAgentBookings(77L)).isEmpty();
    }

    @Test
    void getTravelAgentBookingsByStatus() {
        when(bookingRepository.findByTravelAgentIdAndStatus(77L, BookingStatus.CONFIRMED))
                .thenReturn(List.of(booking(1L, BookingStatus.CONFIRMED)));
        assertThat(bookingService.getTravelAgentBookingsByStatus(77L, BookingStatus.CONFIRMED)).hasSize(1);
    }

    @Test
    void getAllBookings() {
        when(bookingRepository.findAll()).thenReturn(List.of(booking(1L, BookingStatus.RESERVED)));
        assertThat(bookingService.getAllBookings(1L, "ADMIN")).hasSize(1);
    }

    @Test
    void getBookingInternalFound() {
        when(bookingRepository.findById(1L)).thenReturn(Optional.of(booking(1L, BookingStatus.RESERVED)));
        assertThat(bookingService.getBookingInternal(1L).getId()).isEqualTo(1L);
    }

    @Test
    void getBookingInternalNotFound() {
        when(bookingRepository.findById(99L)).thenReturn(Optional.empty());
        assertThatThrownBy(() -> bookingService.getBookingInternal(99L))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Booking not found");
    }

    @Test
    void getBookingByIdAdmin() {
        when(bookingRepository.findById(1L)).thenReturn(Optional.of(booking(1L, BookingStatus.RESERVED)));
        assertThat(bookingService.getBookingById(1L, 10L, "ADMIN", null).getId()).isEqualTo(1L);
    }

    @Test
    void getBookingByIdManager() {
        when(bookingRepository.findById(1L)).thenReturn(Optional.of(booking(1L, BookingStatus.RESERVED)));
        when(hotelRepository.findByManagerId(10L)).thenReturn(List.of(
                Hotel.builder().id(5L).name("Grand Hotel").managerId(10L).build()));
        assertThat(bookingService.getBookingById(1L, 10L, "MANAGER", null).getId()).isEqualTo(1L);
    }

    @Test
    void getBookingByIdTravelAgent() {
        when(bookingRepository.findByTravelAgentIdAndId(77L, 1L))
                .thenReturn(Optional.of(booking(1L, BookingStatus.RESERVED)));
        assertThat(bookingService.getBookingById(1L, 10L, "TRAVEL_AGENT", 77L).getId()).isEqualTo(1L);
    }

    @Test
    void getBookingByIdTravelAgentDenied() {
        when(bookingRepository.findByTravelAgentIdAndId(77L, 1L)).thenReturn(Optional.empty());
        assertThatThrownBy(() -> bookingService.getBookingById(1L, 10L, "TRAVEL_AGENT", 77L))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("access denied");
    }

    @Test
    void getBookingByIdRegularUser() {
        when(bookingRepository.findByUserIdAndId(10L, 1L))
                .thenReturn(Optional.of(booking(1L, BookingStatus.RESERVED)));
        assertThat(bookingService.getBookingById(1L, 10L, "USER", null).getId()).isEqualTo(1L);
    }

    @Test
    void getBookingByIdRegularUserDenied() {
        when(bookingRepository.findByUserIdAndId(10L, 1L)).thenReturn(Optional.empty());
        assertThatThrownBy(() -> bookingService.getBookingById(1L, 10L, "USER", null))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("access denied");
    }

    @Test
    void updateBookingStatusConfirmSendsEvent() {
        Booking b = booking(1L, BookingStatus.RESERVED);
        when(bookingRepository.findById(1L)).thenReturn(Optional.of(b));
        when(bookingRepository.save(any(Booking.class))).thenAnswer(inv -> inv.getArgument(0));

        BookingResponse response = bookingService.updateBookingStatus(1L, BookingStatus.CONFIRMED, 1L, "ADMIN");

        assertThat(response.getStatus()).isEqualTo(BookingStatus.CONFIRMED);
        verify(kafkaProducerService).sendBookingConfirmedEvent(any());
    }

    @Test
    void updateBookingStatusCancelSendsEvent() {
        Booking b = booking(1L, BookingStatus.RESERVED);
        when(bookingRepository.findById(1L)).thenReturn(Optional.of(b));
        when(bookingRepository.save(any(Booking.class))).thenAnswer(inv -> inv.getArgument(0));

        bookingService.updateBookingStatus(1L, BookingStatus.CANCELLED, 1L, "ADMIN");

        verify(kafkaProducerService).sendBookingCancelledEvent(any());
    }

    @Test
    void updateBookingStatusOtherStatusNoEvent() {
        Booking b = booking(1L, BookingStatus.RESERVED);
        when(bookingRepository.findById(1L)).thenReturn(Optional.of(b));
        when(bookingRepository.save(any(Booking.class))).thenAnswer(inv -> inv.getArgument(0));

        bookingService.updateBookingStatus(1L, BookingStatus.PAID, 1L, "ADMIN");

        verify(kafkaProducerService, never()).sendBookingConfirmedEvent(any());
        verify(kafkaProducerService, never()).sendBookingCancelledEvent(any());
    }

    @Test
    void updateBookingStatusAlreadyConfirmedNoDuplicateEvent() {
        Booking b = booking(1L, BookingStatus.CONFIRMED);
        when(bookingRepository.findById(1L)).thenReturn(Optional.of(b));
        when(bookingRepository.save(any(Booking.class))).thenAnswer(inv -> inv.getArgument(0));

        bookingService.updateBookingStatus(1L, BookingStatus.CONFIRMED, 1L, "ADMIN");

        verify(kafkaProducerService, never()).sendBookingConfirmedEvent(any());
    }

    @Test
    void updateBookingStatusNotFound() {
        when(bookingRepository.findById(99L)).thenReturn(Optional.empty());
        assertThatThrownBy(() -> bookingService.updateBookingStatus(99L, BookingStatus.PAID, 1L, "ADMIN"))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Booking not found");
    }

    @Test
    void updateBookingStatusForbiddenForUser() {
        Booking b = booking(1L, BookingStatus.RESERVED);
        when(bookingRepository.findById(1L)).thenReturn(Optional.of(b));

        assertThatThrownBy(() -> bookingService.updateBookingStatus(1L, BookingStatus.PAID, 10L, "USER"))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Insufficient permissions");
    }

    @Test
    void cancelBookingAsOwner() {
        Booking b = booking(1L, BookingStatus.RESERVED);
        when(bookingRepository.findByUserIdAndId(10L, 1L)).thenReturn(Optional.of(b));
        when(bookingRepository.save(any(Booking.class))).thenAnswer(inv -> inv.getArgument(0));

        BookingResponse response = bookingService.cancelBooking(1L, 10L, "USER", null);

        assertThat(response.getStatus()).isEqualTo(BookingStatus.CANCELLED);
        verify(kafkaProducerService).sendBookingCancelledEvent(any());
    }

    @Test
    void cancelBookingPaidThrows() {
        Booking b = booking(1L, BookingStatus.PAID);
        when(bookingRepository.findById(1L)).thenReturn(Optional.of(b));

        assertThatThrownBy(() -> bookingService.cancelBooking(1L, 1L, "ADMIN", null))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Cannot cancel paid booking");
    }

    @Test
    void cancelBookingAdmin() {
        Booking b = booking(1L, BookingStatus.RESERVED);
        when(bookingRepository.findById(1L)).thenReturn(Optional.of(b));
        when(bookingRepository.save(any(Booking.class))).thenAnswer(inv -> inv.getArgument(0));

        assertThat(bookingService.cancelBooking(1L, 1L, "ADMIN", null).getStatus())
                .isEqualTo(BookingStatus.CANCELLED);
    }

    @Test
    void cancelBookingNotFound() {
        when(bookingRepository.findByUserIdAndId(10L, 99L)).thenReturn(Optional.empty());
        assertThatThrownBy(() -> bookingService.cancelBooking(99L, 10L, "USER", null))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void bookingCounts() {
        when(bookingRepository.countByStatus(BookingStatus.PAID)).thenReturn(5L);
        when(bookingRepository.countByBookingTypeAndStatus(BookingType.HOTEL, BookingStatus.RESERVED)).thenReturn(3L);

        assertThat(bookingService.getBookingCountByStatus(BookingStatus.PAID)).isEqualTo(5L);
        assertThat(bookingService.getBookingCountByTypeAndStatus(BookingType.HOTEL, BookingStatus.RESERVED)).isEqualTo(3L);
    }

    @Test
    void updateBookingStatusByTravelAgentCancel() {
        Booking b = booking(1L, BookingStatus.RESERVED);
        when(bookingRepository.findByTravelAgentIdAndId(77L, 1L)).thenReturn(Optional.of(b));
        when(bookingRepository.save(any(Booking.class))).thenAnswer(inv -> inv.getArgument(0));

        BookingResponse response = bookingService.updateBookingStatusByTravelAgent(1L, BookingStatus.CANCELLED, 77L);

        assertThat(response.getStatus()).isEqualTo(BookingStatus.CANCELLED);
        verify(kafkaProducerService).sendBookingUpdatedEvent(any());
    }

    @Test
    void updateBookingStatusByTravelAgentRejectsNonCancel() {
        Booking b = booking(1L, BookingStatus.RESERVED);
        when(bookingRepository.findByTravelAgentIdAndId(77L, 1L)).thenReturn(Optional.of(b));

        assertThatThrownBy(() -> bookingService.updateBookingStatusByTravelAgent(1L, BookingStatus.PAID, 77L))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("can only cancel");
    }

    @Test
    void updateBookingStatusByTravelAgentNotFound() {
        when(bookingRepository.findByTravelAgentIdAndId(77L, 99L)).thenReturn(Optional.empty());
        assertThatThrownBy(() -> bookingService.updateBookingStatusByTravelAgent(99L, BookingStatus.CANCELLED, 77L))
                .isInstanceOf(IllegalArgumentException.class);
    }

    private Room room(Long id, boolean available) {
        Hotel hotel = Hotel.builder().id(5L).name("Grand Hotel").build();
        return Room.builder()
                .id(id)
                .hotel(hotel)
                .roomType("Suite")
                .roomNumber("101")
                .pricePerNight(BigDecimal.valueOf(100))
                .currency("USD")
                .maxOccupancy(2)
                .isAvailable(available)
                .build();
    }

    private CreateBookingForClientRequest clientRequest() {
        return CreateBookingForClientRequest.builder()
                .hotelId(5L)
                .roomId(1L)
                .checkInDate(LocalDate.now().plusDays(10))
                .checkOutDate(LocalDate.now().plusDays(13))
                .numberOfGuests(2)
                .clientUserId(42L)
                .build();
    }

    @Test
    void createBookingForClientSuccess() {
        Room r = room(1L, true);
        when(roomRepository.findById(1L)).thenReturn(Optional.of(r));
        when(bookingRepository.countActiveHotelHolds(anyString(), anyString(), any(), eq(42L)))
                .thenReturn(0L);
        when(bookingRepository.save(any(Booking.class))).thenAnswer(inv -> {
            Booking b = inv.getArgument(0);
            b.setId(11L);
            return b;
        });
        when(roomRepository.save(any(Room.class))).thenAnswer(inv -> inv.getArgument(0));

        BookingResponse response = bookingService.createBookingForClient(clientRequest(), 7L, 77L);

        assertThat(response.getId()).isEqualTo(11L);
        assertThat(response.getUserId()).isEqualTo(42L);
        assertThat(response.getPrice()).isEqualByComparingTo(BigDecimal.valueOf(300));
        assertThat(response.getTravelAgentId()).isEqualTo(77L);
        assertThat(r.getIsAvailable()).isFalse();
        verify(kafkaProducerService).sendBookingCreatedEvent(any());
    }

    @Test
    void createBookingForClientRoomNotFound() {
        when(roomRepository.findById(99L)).thenReturn(Optional.empty());
        CreateBookingForClientRequest request = clientRequest();
        request.setRoomId(99L);

        assertThatThrownBy(() -> bookingService.createBookingForClient(request, 7L, 77L))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Room not found");
    }

    @Test
    void createBookingForClientRoomUnavailable() {
        when(roomRepository.findById(1L)).thenReturn(Optional.of(room(1L, false)));

        assertThatThrownBy(() -> bookingService.createBookingForClient(clientRequest(), 7L, 77L))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Room is not available");
    }

    @Test
    void createBookingForClientHoldLimitReached() {
        when(roomRepository.findById(1L)).thenReturn(Optional.of(room(1L, true)));
        when(bookingRepository.countActiveHotelHolds(anyString(), anyString(), any(), eq(42L)))
                .thenReturn(1L);

        assertThatThrownBy(() -> bookingService.createBookingForClient(clientRequest(), 7L, 77L))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("currently on hold");
    }

    @Test
    void expireOverdueHoldsCancelsExpired() {
        Booking expired = booking(1L, BookingStatus.RESERVED);
        expired.setHoldExpiresAt(LocalDateTime.now().minusMinutes(5));
        when(bookingRepository.findExpiredHolds(any())).thenReturn(List.of(expired));
        when(bookingRepository.save(any(Booking.class))).thenAnswer(inv -> inv.getArgument(0));

        bookingService.expireOverdueHolds();

        assertThat(expired.getStatus()).isEqualTo(BookingStatus.CANCELLED);
        verify(kafkaProducerService).sendBookingCancelledEvent(any());
    }

    @Test
    void expireOverdueHoldsNoExpired() {
        when(bookingRepository.findExpiredHolds(any())).thenReturn(List.of());

        bookingService.expireOverdueHolds();

        verify(bookingRepository, never()).save(any());
        verify(kafkaProducerService, never()).sendBookingCancelledEvent(any());
    }
}
