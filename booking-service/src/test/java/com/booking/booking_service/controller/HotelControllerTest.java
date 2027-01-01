package com.booking.booking_service.controller;

import com.booking.booking_service.dto.HotelResponse;
import com.booking.booking_service.dto.RoomResponse;
import com.booking.booking_service.service.HotelPhotoService;
import com.booking.booking_service.service.HotelService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class HotelControllerTest {

    @Mock
    private HotelService hotelService;

    @Mock
    private HotelPhotoService hotelPhotoService;

    private HotelController controller;

    @BeforeEach
    void setUp() {
        controller = new HotelController(hotelService, hotelPhotoService);
    }

    @Test
    void getAllHotelsPublic() {
        Page<HotelResponse> page = new PageImpl<>(List.of(HotelResponse.builder().id(1L).build()));
        when(hotelService.getAllHotelsPublic(any())).thenReturn(page);
        assertThat(controller.getAllHotelsPublic(PageRequest.of(0, 10)).getBody().getContent()).hasSize(1);
    }

    @Test
    void getHotelByIdPublic() {
        when(hotelService.getHotelById(1L)).thenReturn(HotelResponse.builder().id(1L).build());
        assertThat(controller.getHotelByIdPublic(1L).getBody().getId()).isEqualTo(1L);
    }

    @Test
    void searchByCityPublic() {
        when(hotelService.searchHotelsByCity("Paris")).thenReturn(List.of());
        assertThat(controller.searchHotelsByCityPublic("Paris").getBody()).isEmpty();
    }

    @Test
    void searchByCountryPublic() {
        when(hotelService.searchHotelsByCountry("France")).thenReturn(List.of());
        assertThat(controller.searchHotelsByCountryPublic("France").getBody()).isEmpty();
    }

    @Test
    void searchByNamePublic() {
        when(hotelService.searchHotelsByName("Grand")).thenReturn(List.of());
        assertThat(controller.searchHotelsByNamePublic("Grand").getBody()).isEmpty();
    }

    @Test
    void searchByStarRatingPublic() {
        when(hotelService.searchHotelsByStarRating(4)).thenReturn(List.of());
        assertThat(controller.searchHotelsByStarRatingPublic(4).getBody()).isEmpty();
    }

    @Test
    void getHotelRoomsPublic() {
        when(hotelService.getHotelRooms(1L)).thenReturn(List.of(RoomResponse.builder().id(2L).build()));
        assertThat(controller.getHotelRoomsPublic(1L).getBody()).hasSize(1);
    }

    @Test
    void getAvailableRoomsPublic() {
        when(hotelService.getAvailableRoomsByOccupancy(1L, 2)).thenReturn(List.of());
        assertThat(controller.getAvailableRoomsByOccupancyPublic(1L, 2).getBody()).isEmpty();
        verify(hotelService).getAvailableRoomsByOccupancy(1L, 2);
    }

    @Test
    void getPopularCountries() {
        when(hotelService.getPopularCountries()).thenReturn(List.of());
        assertThat(controller.getPopularCountries().getBody()).isEmpty();
    }

    @Test
    void getAllHotels() {
        when(hotelService.getAllHotels(any())).thenReturn(new PageImpl<>(List.of()));
        assertThat(controller.getAllHotels(PageRequest.of(0, 5)).getStatusCode().value()).isEqualTo(200);
    }

    @Test
    void getHotelById() {
        when(hotelService.getHotelById(3L)).thenReturn(HotelResponse.builder().id(3L).build());
        assertThat(controller.getHotelById(3L).getBody().getId()).isEqualTo(3L);
    }

    @Test
    void searchEndpoints() {
        when(hotelService.searchHotelsByCity("Lyon")).thenReturn(List.of());
        when(hotelService.searchHotelsByCountry("Italy")).thenReturn(List.of());
        when(hotelService.searchHotelsByName("Hotel")).thenReturn(List.of());
        when(hotelService.searchHotelsByStarRating(5)).thenReturn(List.of());

        assertThat(controller.searchHotelsByCity("Lyon").getBody()).isEmpty();
        assertThat(controller.searchHotelsByCountry("Italy").getBody()).isEmpty();
        assertThat(controller.searchHotelsByName("Hotel").getBody()).isEmpty();
        assertThat(controller.searchHotelsByStarRating(5).getBody()).isEmpty();
    }

    @Test
    void getHotelRoomsAndAvailable() {
        when(hotelService.getHotelRooms(1L)).thenReturn(List.of());
        when(hotelService.getAvailableRoomsByOccupancy(1L, null)).thenReturn(List.of());
        assertThat(controller.getHotelRooms(1L).getBody()).isEmpty();
        assertThat(controller.getAvailableRoomsByOccupancy(1L, null).getBody()).isEmpty();
    }

    @Test
    void adminEndpoints() {
        when(hotelService.getAllHotelsAdmin(any(), eq(1L), eq("ADMIN")))
                .thenReturn(new PageImpl<>(List.of()));
        when(hotelService.getAllHotelRoomsAdmin(1L, 1L, "ADMIN")).thenReturn(List.of());

        assertThat(controller.getAllHotelsAdmin(PageRequest.of(0, 10), 1L, "ADMIN")
                .getStatusCode().value()).isEqualTo(200);
        assertThat(controller.getAllHotelRoomsAdmin(1L, 1L, "ADMIN").getBody()).isEmpty();
    }
}
