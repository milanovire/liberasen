package com.booking.booking_service.service;

import com.booking.booking_service.entity.Hotel;
import com.booking.booking_service.repository.HotelRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class HotelIndexingServiceTest {

    @Mock
    private HotelRepository hotelRepository;
    @Mock
    private SearchService searchService;

    private HotelIndexingService service() {
        return new HotelIndexingService(hotelRepository, searchService);
    }

    private Hotel hotel(Long id, String name) {
        return Hotel.builder()
                .id(id)
                .name(name)
                .address("addr")
                .city("Paris")
                .country("France")
                .description("desc")
                .amenities("wifi")
                .starRating(4)
                .rating(4.2)
                .isActive(true)
                .build();
    }

    @Test
    void syncAllHotelsIndexesAll() throws Exception {
        HotelIndexingService service = service();
        when(hotelRepository.findAll()).thenReturn(List.of(hotel(1L, "A"), hotel(2L, "B")));

        service.syncAllHotels();

        verify(searchService).deleteByIdPrefix("hotel:");
        verify(searchService, org.mockito.Mockito.times(2)).indexDocument(any());
    }

    @Test
    void syncAllHotelsContinuesAfterIndexFailure() throws Exception {
        HotelIndexingService service = service();
        when(hotelRepository.findAll()).thenReturn(List.of(hotel(1L, "A"), hotel(2L, "B")));
        doThrow(new RuntimeException("index error")).doNothing()
                .when(searchService).indexDocument(any());

        service.syncAllHotels();

        verify(searchService, org.mockito.Mockito.times(2)).indexDocument(any());
    }

    @Test
    void syncAllHotelsHandlesRepositoryFailure() throws Exception {
        HotelIndexingService service = service();
        when(hotelRepository.findAll()).thenThrow(new RuntimeException("db down"));

        service.syncAllHotels();

        verify(searchService, never()).indexDocument(any());
    }

    @Test
    void indexHotelSwallowsErrors() throws Exception {
        HotelIndexingService service = service();
        doThrow(new RuntimeException("fail")).when(searchService).indexDocument(any());

        service.indexHotel(hotel(1L, "A"));

        verify(searchService).indexDocument(any());
    }

    @Test
    void removeHotel() throws Exception {
        HotelIndexingService service = service();
        service.removeHotel(5L);
        verify(searchService).deleteDocument("hotel:5");
    }

    @Test
    void removeHotelSwallowsErrors() throws Exception {
        HotelIndexingService service = service();
        doThrow(new RuntimeException("fail")).when(searchService).deleteDocument(anyString());
        service.removeHotel(5L);
    }

    @Test
    void onApplicationReadyTriggersSync() throws Exception {
        HotelIndexingService service = service();
        when(hotelRepository.findAll()).thenReturn(List.of());
        service.onApplicationReady();
        verify(searchService).deleteByIdPrefix("hotel:");
    }
}
