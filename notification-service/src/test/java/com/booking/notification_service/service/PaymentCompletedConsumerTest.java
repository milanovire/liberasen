package com.booking.notification_service.service;

import com.booking.notification_service.dto.BookingNotificationRequest;
import com.booking.notification_service.dto.PaymentCompletedEvent;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.SerializationFeature;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Spy;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class PaymentCompletedConsumerTest {

    @Mock
    private EmailService emailService;

    @Spy
    private ObjectMapper objectMapper = new ObjectMapper()
            .registerModule(new JavaTimeModule())
            .disable(SerializationFeature.WRITE_DATES_AS_TIMESTAMPS);

    @InjectMocks
    private PaymentCompletedConsumer consumer;

    private String toJson(PaymentCompletedEvent event) {
        try {
            return objectMapper.writeValueAsString(event);
        } catch (Exception e) {
            throw new RuntimeException(e);
        }
    }

    private PaymentCompletedEvent baseEvent(String bookingType) {
        PaymentCompletedEvent event = new PaymentCompletedEvent();
        event.setOrderId("ORD-1");
        event.setUserId("1");
        event.setUserEmail("user@example.com");
        event.setFirstName("John");
        event.setLastName("Doe");
        event.setBookingType(bookingType);
        event.setTotalAmount(new BigDecimal("150.00"));
        event.setPaymentDate(LocalDateTime.now());
        return event;
    }

    @Test
    void handlePaymentCompleted_hotelEvent_sendsEmailWithHotelFields() {
        PaymentCompletedEvent event = baseEvent("HOTEL");
        event.setHotelName("Grand Hotel");
        event.setRoomNumber("101");
        event.setRoomType("Double");
        event.setCheckInDate(LocalDateTime.now().plusDays(1));
        event.setCheckOutDate(LocalDateTime.now().plusDays(3));

        when(emailService.sendBookingConfirmationEmail(any())).thenReturn(true);

        consumer.handlePaymentCompleted(toJson(event));

        ArgumentCaptor<BookingNotificationRequest> captor =
                ArgumentCaptor.forClass(BookingNotificationRequest.class);
        verify(emailService).sendBookingConfirmationEmail(captor.capture());

        BookingNotificationRequest request = captor.getValue();
        assertEquals("user@example.com", request.getUserEmail());
        assertEquals("HOTEL", request.getBookingType());
        assertEquals("Grand Hotel", request.getHotelName());
        assertEquals("101", request.getRoomNumber());
        assertEquals(new BigDecimal("150.00"), request.getTotalAmount());
    }

    @Test
    void handlePaymentCompleted_flightEvent_sendsEmailWithFlightFields() {
        PaymentCompletedEvent event = baseEvent("FLIGHT");
        event.setFlightNumber("SU123");
        event.setAircraftName("Boeing 777");
        event.setDepartureTime(LocalDateTime.now().plusDays(2));
        event.setDepartureAirport("SVO");
        event.setArrivalAirport("DXB");

        when(emailService.sendBookingConfirmationEmail(any())).thenReturn(true);

        consumer.handlePaymentCompleted(toJson(event));

        ArgumentCaptor<BookingNotificationRequest> captor =
                ArgumentCaptor.forClass(BookingNotificationRequest.class);
        verify(emailService).sendBookingConfirmationEmail(captor.capture());

        BookingNotificationRequest request = captor.getValue();
        assertEquals("FLIGHT", request.getBookingType());
        assertEquals("SU123", request.getFlightNumber());
        assertEquals("Boeing 777", request.getAircraftName());
        assertEquals("SVO", request.getDepartureAirport());
        assertEquals("DXB", request.getArrivalAirport());
    }

    @Test
    void handlePaymentCompleted_taxiEvent_sendsEmailWithTaxiFields() {
        PaymentCompletedEvent event = baseEvent("TAXI");
        event.setTaxiNumber("T-42");
        event.setPickupTime(LocalDateTime.now().plusHours(1));
        event.setPickupLocation("Red Square");
        event.setDestinationLocation("Airport");

        when(emailService.sendBookingConfirmationEmail(any())).thenReturn(true);

        consumer.handlePaymentCompleted(toJson(event));

        ArgumentCaptor<BookingNotificationRequest> captor =
                ArgumentCaptor.forClass(BookingNotificationRequest.class);
        verify(emailService).sendBookingConfirmationEmail(captor.capture());

        BookingNotificationRequest request = captor.getValue();
        assertEquals("TAXI", request.getBookingType());
        assertEquals("T-42", request.getTaxiNumber());
        assertEquals("Red Square", request.getPickupLocation());
        assertEquals("Airport", request.getDestinationLocation());
    }

    @Test
    void handlePaymentCompleted_unknownType_sendsEmailWithoutTypeSpecificFields() {
        when(emailService.sendBookingConfirmationEmail(any())).thenReturn(true);

        consumer.handlePaymentCompleted(toJson(baseEvent("TRAIN")));

        verify(emailService).sendBookingConfirmationEmail(any());
    }

    @Test
    void handlePaymentCompleted_emailFails_doesNotThrow() {
        when(emailService.sendBookingConfirmationEmail(any())).thenReturn(false);

        assertDoesNotThrow(() ->
                consumer.handlePaymentCompleted(toJson(baseEvent("HOTEL"))));
        verify(emailService).sendBookingConfirmationEmail(any());
    }

    @Test
    void handlePaymentCompleted_emailServiceThrows_doesNotPropagate() {
        when(emailService.sendBookingConfirmationEmail(any()))
                .thenThrow(new RuntimeException("mail error"));

        assertDoesNotThrow(() ->
                consumer.handlePaymentCompleted(toJson(baseEvent("HOTEL"))));
    }

    @Test
    void handlePaymentCompleted_invalidJson_doesNotThrow() {
        assertDoesNotThrow(() -> consumer.handlePaymentCompleted("not-json"));
        verifyNoInteractions(emailService);
    }
}
