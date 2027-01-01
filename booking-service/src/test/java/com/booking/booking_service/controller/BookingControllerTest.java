package com.booking.booking_service.controller;

import com.booking.booking_service.dto.BookingResponse;
import com.booking.booking_service.dto.CreateBookingForClientRequest;
import com.booking.booking_service.dto.CreateBookingRequest;
import com.booking.booking_service.entity.BookingStatus;
import com.booking.booking_service.entity.BookingType;
import com.booking.booking_service.service.BookingService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class BookingControllerTest {

    @Mock
    private BookingService bookingService;

    private BookingController controller;

    @BeforeEach
    void setUp() {
        controller = new BookingController(bookingService);
    }

    private BookingResponse response() {
        return BookingResponse.builder().id(1L).userId(10L).status(BookingStatus.RESERVED).build();
    }

    private CreateBookingRequest request() {
        return CreateBookingRequest.builder()
                .bookingType(BookingType.HOTEL)
                .price(BigDecimal.TEN)
                .build();
    }

    @Test
    void createBookingDelegatesToService() {
        when(bookingService.createBooking(any(), eq(10L), eq("USER"), eq(null), isNull()))
                .thenReturn(response());

        var result = controller.createBooking(request(), 10L, "USER", null, null);

        assertThat(result.getStatusCode().value()).isEqualTo(200);
        assertThat(result.getBody().getId()).isEqualTo(1L);
    }

    @Test
    void createBookingWithAuthDelegates() {
        when(bookingService.createBooking(any(), eq(10L), eq("USER"), eq(77L), isNull()))
                .thenReturn(response());

        var result = controller.createBookingWithAuth(request(), 10L, "USER", 77L, null);

        assertThat(result.getStatusCode().value()).isEqualTo(200);
        verify(bookingService).createBooking(any(), eq(10L), eq("USER"), eq(77L), isNull());
    }

    @Test
    void getMyBookingsForRegularUser() {
        when(bookingService.getUserBookings(10L)).thenReturn(List.of(response()));

        var result = controller.getMyBookings(10L, "USER", null);

        assertThat(result.getBody()).hasSize(1);
        verify(bookingService, org.mockito.Mockito.never()).getTravelAgentBookings(anyLong());
    }

    @Test
    void getMyBookingsForTravelAgent() {
        when(bookingService.getTravelAgentBookings(77L)).thenReturn(List.of(response()));

        var result = controller.getMyBookings(10L, "TRAVEL_AGENT", 77L);

        assertThat(result.getBody()).hasSize(1);
        verify(bookingService).getTravelAgentBookings(77L);
    }

    @Test
    void getBookingInternalDelegates() {
        when(bookingService.getBookingInternal(5L)).thenReturn(response());
        var result = controller.getBookingInternal(5L);
        assertThat(result.getBody().getId()).isEqualTo(1L);
    }

    @Test
    void getBookingByIdDelegates() {
        when(bookingService.getBookingById(5L, 10L, "USER", null)).thenReturn(response());
        var result = controller.getBookingById(5L, 10L, "USER", null);
        assertThat(result.getBody().getId()).isEqualTo(1L);
    }

    @Test
    void updateBookingStatusDelegates() {
        when(bookingService.updateBookingStatus(5L, BookingStatus.CONFIRMED, 1L, "ADMIN"))
                .thenReturn(response());
        var result = controller.updateBookingStatus(5L, BookingStatus.CONFIRMED, 1L, "ADMIN");
        assertThat(result.getBody()).isNotNull();
    }

    @Test
    void cancelBookingDelegates() {
        when(bookingService.cancelBooking(5L, 10L, "USER", null)).thenReturn(response());
        var result = controller.cancelBooking(5L, 10L, "USER", null);
        assertThat(result.getBody()).isNotNull();
    }

    @Test
    void getAllBookingsDelegates() {
        when(bookingService.getAllBookings(1L, "ADMIN")).thenReturn(List.of(response()));
        assertThat(controller.getAllBookings(1L, "ADMIN").getBody()).hasSize(1);
    }

    @Test
    void getBookingCountByStatusDelegates() {
        when(bookingService.getBookingCountByStatus(BookingStatus.PAID, 1L, "ADMIN")).thenReturn(7L);
        assertThat(controller.getBookingCountByStatus(BookingStatus.PAID, 1L, "ADMIN").getBody())
                .isEqualTo(7L);
    }

    @Test
    void getTravelAgentBookingsDelegates() {
        when(bookingService.getTravelAgentBookings(77L)).thenReturn(List.of());
        assertThat(controller.getTravelAgentBookings(77L).getBody()).isEmpty();
    }

    @Test
    void getTravelAgentBookingsByStatusDelegates() {
        when(bookingService.getTravelAgentBookingsByStatus(77L, BookingStatus.CANCELLED))
                .thenReturn(List.of(response()));
        assertThat(controller.getTravelAgentBookingsByStatus(BookingStatus.CANCELLED, 77L).getBody())
                .hasSize(1);
    }

    @Test
    void cancelBookingByTravelAgentDelegates() {
        when(bookingService.updateBookingStatusByTravelAgent(5L, BookingStatus.CANCELLED, 77L))
                .thenReturn(response());
        var result = controller.cancelBookingByTravelAgent(5L, 77L);
        assertThat(result.getBody()).isNotNull();
        verify(bookingService).updateBookingStatusByTravelAgent(5L, BookingStatus.CANCELLED, 77L);
    }

    @Test
    void createBookingForClientDelegates() {
        CreateBookingForClientRequest req = CreateBookingForClientRequest.builder()
                .hotelId(1L).roomId(2L)
                .checkInDate(LocalDate.now().plusDays(1))
                .checkOutDate(LocalDate.now().plusDays(3))
                .clientUserId(42L)
                .build();
        when(bookingService.createBookingForClient(any(), eq(7L), eq(77L), isNull())).thenReturn(response());

        var result = controller.createBookingForClient(req, 7L, 77L, null);

        assertThat(result.getStatusCode().value()).isEqualTo(200);
        verify(bookingService).createBookingForClient(req, 7L, 77L, null);
    }
}
