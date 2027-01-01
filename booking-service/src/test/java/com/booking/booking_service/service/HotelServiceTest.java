package com.booking.booking_service.service;

import com.booking.booking_service.dto.*;
import com.booking.booking_service.entity.Booking;
import com.booking.booking_service.entity.BookingStatus;
import com.booking.booking_service.entity.Hotel;
import com.booking.booking_service.entity.Room;
import com.booking.booking_service.repository.BookingRepository;
import com.booking.booking_service.repository.HotelRepository;
import com.booking.booking_service.repository.RoomRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class HotelServiceTest {

    @Mock
    private HotelRepository hotelRepository;
    @Mock
    private RoomRepository roomRepository;
    @Mock
    private BookingRepository bookingRepository;
    @Mock
    private HotelIndexingService hotelIndexingService;

    private HotelService hotelService;

    @BeforeEach
    void setUp() {
        hotelService = new HotelService(hotelRepository, roomRepository, bookingRepository, hotelIndexingService);
    }

    private Hotel hotel(Long id, String name) {
        return Hotel.builder()
                .id(id)
                .name(name)
                .address("1 Main St")
                .city("Paris")
                .country("France")
                .rating(4.5)
                .starRating(5)
                .isActive(true)
                .createdAt(LocalDateTime.now())
                .build();
    }

    private Room room(Long id, Long hotelId, String roomNumber) {
        return Room.builder()
                .id(id)
                .hotel(hotel(hotelId, "Grand Hotel"))
                .roomType("Suite")
                .roomNumber(roomNumber)
                .pricePerNight(BigDecimal.valueOf(100))
                .maxOccupancy(2)
                .isAvailable(true)
                .createdAt(LocalDateTime.now())
                .build();
    }

    @Test
    void getAllHotelsPublic() {
        when(hotelRepository.findByIsActiveTrue(any())).thenReturn(new PageImpl<>(List.of(hotel(1L, "H"))));
        Page<HotelResponse> result = hotelService.getAllHotelsPublic(PageRequest.of(0, 10));
        assertThat(result.getContent()).hasSize(1);
        assertThat(result.getContent().get(0).getName()).isEqualTo("H");
    }

    @Test
    void getAllHotels() {
        when(hotelRepository.findByIsActiveTrue(any())).thenReturn(new PageImpl<>(List.of()));
        assertThat(hotelService.getAllHotels(PageRequest.of(0, 10)).getContent()).isEmpty();
    }

    @Test
    void getHotelById() {
        when(hotelRepository.findByIdAndIsActiveTrue(1L)).thenReturn(Optional.of(hotel(1L, "H")));
        assertThat(hotelService.getHotelById(1L).getId()).isEqualTo(1L);
    }

    @Test
    void getHotelByIdNotFound() {
        when(hotelRepository.findByIdAndIsActiveTrue(99L)).thenReturn(Optional.empty());
        assertThatThrownBy(() -> hotelService.getHotelById(99L))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Hotel not found");
    }

    @Test
    void searchByCityCountryNameStars() {
        when(hotelRepository.findByCityAndIsActiveTrue("Paris")).thenReturn(List.of(hotel(1L, "A")));
        when(hotelRepository.findByCountryAndIsActiveTrue("France")).thenReturn(List.of(hotel(2L, "B")));
        when(hotelRepository.findByNameContainingAndIsActiveTrue("Grand")).thenReturn(List.of(hotel(3L, "C")));
        when(hotelRepository.findByStarRatingGreaterThanEqualAndIsActiveTrue(4)).thenReturn(List.of(hotel(4L, "D")));

        assertThat(hotelService.searchHotelsByCity("Paris")).hasSize(1);
        assertThat(hotelService.searchHotelsByCountry("France")).hasSize(1);
        assertThat(hotelService.searchHotelsByName("Grand")).hasSize(1);
        assertThat(hotelService.searchHotelsByStarRating(4)).hasSize(1);
    }

    @Test
    void getHotelRoomsMapsHoldInfo() {
        Room r = room(1L, 5L, "101");
        when(roomRepository.findByHotelIdAndIsAvailableTrue(5L)).thenReturn(List.of(r));
        Booking hold = Booking.builder()
                .id(9L).userId(33L).status(BookingStatus.RESERVED)
                .hotelName("Grand Hotel").roomNumber("101")
                .holdExpiresAt(LocalDateTime.now().plusMinutes(10))
                .build();
        when(bookingRepository.findActiveHotelHoldsByHotel(any(), any()))
                .thenReturn(List.of(hold));

        List<RoomResponse> rooms = hotelService.getHotelRooms(5L);

        assertThat(rooms).hasSize(1);
        assertThat(rooms.get(0).getOnHold()).isTrue();
        assertThat(rooms.get(0).getHeldByUserIds()).containsExactly(33L);
        assertThat(rooms.get(0).getHoldExpiresAt()).isNotNull();
    }

    @Test
    void getHotelRoomsEmpty() {
        when(roomRepository.findByHotelIdAndIsAvailableTrue(5L)).thenReturn(List.of());
        assertThat(hotelService.getHotelRooms(5L)).isEmpty();
        verify(bookingRepository, never()).findActiveHotelHoldsByHotel(any(), any());
    }

    @Test
    void getAvailableRoomsByOccupancy() {
        Room r = room(1L, 5L, "101");
        when(roomRepository.findAvailableRoomsByHotelAndOccupancy(5L, 2)).thenReturn(List.of(r));
        when(bookingRepository.findActiveHotelHoldsByHotel(any(), any())).thenReturn(List.of());

        List<RoomResponse> rooms = hotelService.getAvailableRoomsByOccupancy(5L, 2);

        assertThat(rooms).hasSize(1);
        assertThat(rooms.get(0).getOnHold()).isFalse();
    }

    @Test
    void getPopularCountries() {
        Object[] row = {"France", "Paris", 4.5, 3L};
        when(hotelRepository.findPopularCountries()).thenReturn(List.<Object[]>of(row));

        List<CountryResponse> result = hotelService.getPopularCountries();

        assertThat(result).hasSize(1);
        assertThat(result.get(0).getCountry()).isEqualTo("France");
        assertThat(result.get(0).getCity()).isEqualTo("Paris");
        assertThat(result.get(0).getHotelCount()).isEqualTo(3);
        assertThat(result.get(0).getDescription()).isEqualTo("The City of Light");
    }

    @Test
    void getPopularCountriesOtherCountry() {
        Object[] row = {"Atlantis", "Nowhere", 3.0, 1L};
        when(hotelRepository.findPopularCountries()).thenReturn(List.<Object[]>of(row));
        assertThat(hotelService.getPopularCountries().get(0).getDescription())
                .isEqualTo("Amazing Destination");
    }

    @Test
    void getAllHotelsAdmin() {
        when(hotelRepository.findAll(any(org.springframework.data.domain.Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(hotel(1L, "H"))));
        assertThat(hotelService.getAllHotelsAdmin(PageRequest.of(0, 10), 1L, "ADMIN").getContent()).hasSize(1);
    }

    @Test
    void getAllHotelRoomsAdmin() {
        when(hotelRepository.findById(5L)).thenReturn(Optional.of(hotel(5L, "H")));
        when(roomRepository.findByHotelId(5L)).thenReturn(List.of(room(1L, 5L, "101")));
        assertThat(hotelService.getAllHotelRoomsAdmin(5L, 1L, "ADMIN")).hasSize(1);
    }

    @Test
    void createHotel() {
        Hotel saved = hotel(1L, "New Hotel");
        when(hotelRepository.save(any(Hotel.class))).thenReturn(saved);

        HotelResponse response = hotelService.createHotel(CreateHotelRequest.builder()
                .name("New Hotel").address("a").city("c").country("France").build(), 1L, "ADMIN");

        assertThat(response.getId()).isEqualTo(1L);
        verify(hotelIndexingService).indexHotel(saved);
    }

    @Test
    void updateHotel() {
        Hotel existing = hotel(1L, "Old");
        when(hotelRepository.findById(1L)).thenReturn(Optional.of(existing));
        when(hotelRepository.save(any(Hotel.class))).thenAnswer(inv -> inv.getArgument(0));

        HotelResponse response = hotelService.updateHotel(1L, UpdateHotelRequest.builder()
                .name("New Name").city("Lyon").isActive(false).build(), 1L, "ADMIN");

        assertThat(response.getName()).isEqualTo("New Name");
        assertThat(response.getCity()).isEqualTo("Lyon");
        assertThat(response.getIsActive()).isFalse();
        verify(hotelIndexingService).indexHotel(existing);
    }

    @Test
    void updateHotelNotFound() {
        when(hotelRepository.findById(99L)).thenReturn(Optional.empty());
        assertThatThrownBy(() -> hotelService.updateHotel(99L, UpdateHotelRequest.builder().build(), 1L, "ADMIN"))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void deleteHotel() {
        Hotel h = hotel(1L, "H");
        when(hotelRepository.findById(1L)).thenReturn(Optional.of(h));
        hotelService.deleteHotel(1L, 1L, "ADMIN");
        verify(hotelRepository).delete(h);
        verify(hotelIndexingService).removeHotel(1L);
    }

    @Test
    void deleteHotelNotFound() {
        when(hotelRepository.findById(99L)).thenReturn(Optional.empty());
        assertThatThrownBy(() -> hotelService.deleteHotel(99L, 1L, "ADMIN"))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void createRoom() {
        Hotel h = hotel(5L, "H");
        when(hotelRepository.findById(5L)).thenReturn(Optional.of(h));
        when(roomRepository.findByHotelIdAndRoomNumber(5L, "101")).thenReturn(Optional.empty());
        Room saved = room(1L, 5L, "101");
        when(roomRepository.save(any(Room.class))).thenReturn(saved);

        RoomResponse response = hotelService.createRoom(CreateRoomRequest.builder()
                .hotelId(5L).roomType("Suite").roomNumber("101")
                .pricePerNight(BigDecimal.TEN).maxOccupancy(2).build(), 1L, "ADMIN");

        assertThat(response.getId()).isEqualTo(1L);
    }

    @Test
    void createRoomHotelNotFound() {
        when(hotelRepository.findById(99L)).thenReturn(Optional.empty());
        assertThatThrownBy(() -> hotelService.createRoom(CreateRoomRequest.builder()
                .hotelId(99L).roomNumber("1").build(), 1L, "ADMIN"))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Hotel not found");
    }

    @Test
    void createRoomDuplicateNumber() {
        Hotel h = hotel(5L, "H");
        when(hotelRepository.findById(5L)).thenReturn(Optional.of(h));
        when(roomRepository.findByHotelIdAndRoomNumber(5L, "101"))
                .thenReturn(Optional.of(room(1L, 5L, "101")));

        assertThatThrownBy(() -> hotelService.createRoom(CreateRoomRequest.builder()
                .hotelId(5L).roomType("Suite").roomNumber("101")
                .pricePerNight(BigDecimal.TEN).maxOccupancy(2).build(), 1L, "ADMIN"))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("already exists");
    }

    @Test
    void updateRoom() {
        Room r = room(1L, 5L, "101");
        when(roomRepository.findById(1L)).thenReturn(Optional.of(r));
        when(roomRepository.findByHotelIdAndRoomNumber(5L, "202")).thenReturn(Optional.empty());
        when(roomRepository.save(any(Room.class))).thenAnswer(inv -> inv.getArgument(0));

        RoomResponse response = hotelService.updateRoom(1L, UpdateRoomRequest.builder()
                .roomNumber("202").pricePerNight(BigDecimal.valueOf(150)).build(), 1L, "ADMIN");

        assertThat(response.getRoomNumber()).isEqualTo("202");
        assertThat(response.getPricePerNight()).isEqualByComparingTo(BigDecimal.valueOf(150));
    }

    @Test
    void updateRoomNotFound() {
        when(roomRepository.findById(99L)).thenReturn(Optional.empty());
        assertThatThrownBy(() -> hotelService.updateRoom(99L, UpdateRoomRequest.builder().build(), 1L, "ADMIN"))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Room not found");
    }

    @Test
    void updateRoomDuplicateNumber() {
        Room r = room(1L, 5L, "101");
        Room other = room(2L, 5L, "202");
        when(roomRepository.findById(1L)).thenReturn(Optional.of(r));
        when(roomRepository.findByHotelIdAndRoomNumber(5L, "202")).thenReturn(Optional.of(other));

        assertThatThrownBy(() -> hotelService.updateRoom(1L, UpdateRoomRequest.builder().roomNumber("202").build(), 1L, "ADMIN"))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("already exists");
    }

    @Test
    void deleteRoom() {
        Room r = room(1L, 5L, "101");
        when(roomRepository.findById(1L)).thenReturn(Optional.of(r));
        hotelService.deleteRoom(1L, 1L, "ADMIN");
        verify(roomRepository).delete(r);
    }

    @Test
    void deleteRoomNotFound() {
        when(roomRepository.findById(99L)).thenReturn(Optional.empty());
        assertThatThrownBy(() -> hotelService.deleteRoom(99L, 1L, "ADMIN"))
                .isInstanceOf(IllegalArgumentException.class);
    }
}
