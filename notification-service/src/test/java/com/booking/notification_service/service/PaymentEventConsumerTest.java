package com.booking.notification_service.service;

import com.booking.notification_service.dto.PaymentEvent;
import com.booking.notification_service.service.EmailService;
import com.booking.notification_service.service.NotificationService;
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
class PaymentEventConsumerTest {

    @Mock
    private NotificationService notificationService;

    @Mock
    private EmailService emailService;

    @Spy
    private ObjectMapper objectMapper = new ObjectMapper()
            .registerModule(new JavaTimeModule())
            .disable(SerializationFeature.WRITE_DATES_AS_TIMESTAMPS);

    @InjectMocks
    private PaymentEventConsumer consumer;

    private String toJson(PaymentEvent event) {
        try {
            return objectMapper.writeValueAsString(event);
        } catch (Exception e) {
            throw new RuntimeException(e);
        }
    }

    private PaymentEvent baseEvent(String eventType) {
        return PaymentEvent.builder()
                .orderId(100L)
                .bookingId(10L)
                .userId(1L)
                .userEmail("user@example.com")
                .userFirstName("John")
                .userLastName("Doe")
                .amount(new BigDecimal("99.99"))
                .currency("USD")
                .paymentStatus("COMPLETED")
                .paymentMethod("CARD")
                .transactionId("TXN-1")
                .paymentDate(LocalDateTime.now())
                .eventTimestamp(LocalDateTime.now())
                .eventType(eventType)
                .build();
    }

    @Test
    void handlePaymentEvent_paymentCreated_sendsNotification() {
        consumer.handlePaymentEvent(toJson(baseEvent("PAYMENT_CREATED")), "payment-events", 0, 0L);

        verify(notificationService).sendNotification(
                eq(1L), eq("user@example.com"), eq("John"), eq("Doe"),
                eq("PAYMENT_CREATED"), contains("Payment Initiated"),
                anyString(), eq("100"), eq("PAYMENT"), anyString());
    }

    @Test
    void handlePaymentEvent_paymentFailed_withReason_sendsNotification() {
        PaymentEvent event = baseEvent("PAYMENT_FAILED");
        event.setFailureReason("Insufficient funds");

        consumer.handlePaymentEvent(toJson(event), "payment-events", 0, 1L);

        ArgumentCaptor<String> contentCaptor = ArgumentCaptor.forClass(String.class);
        verify(notificationService).sendNotification(
                eq(1L), eq("user@example.com"), eq("John"), eq("Doe"),
                eq("PAYMENT_FAILED"), contains("Payment Failed"),
                contentCaptor.capture(), eq("100"), eq("PAYMENT"), anyString());

        assertTrue(contentCaptor.getValue().contains("Insufficient funds"));
    }

    @Test
    void handlePaymentEvent_paymentFailed_withoutReason_omitsReason() {
        consumer.handlePaymentEvent(toJson(baseEvent("PAYMENT_FAILED")), "payment-events", 0, 2L);

        ArgumentCaptor<String> contentCaptor = ArgumentCaptor.forClass(String.class);
        verify(notificationService).sendNotification(
                anyLong(), anyString(), anyString(), anyString(), anyString(),
                anyString(), contentCaptor.capture(), anyString(), anyString(), anyString());

        assertFalse(contentCaptor.getValue().contains("Failure Reason"));
    }

    @Test
    void handlePaymentEvent_paymentCompleted_withEmail_sendsConfirmationAndSaves() {
        when(emailService.sendBookingConfirmationEmail(any())).thenReturn(true);

        consumer.handlePaymentEvent(toJson(baseEvent("PAYMENT_COMPLETED")), "payment-events", 0, 3L);

        verify(emailService).sendBookingConfirmationEmail(any());
        verify(notificationService).saveNotificationOnly(
                eq(1L), eq("user@example.com"), eq("John"), eq("Doe"),
                eq("PAYMENT_COMPLETED"), contains("Payment successful"),
                anyString(), eq("100"), eq("PAYMENT"), anyString());
    }

    @Test
    void handlePaymentEvent_paymentCompleted_nullEmail_savesPlaceholderNotification() {
        PaymentEvent event = baseEvent("PAYMENT_COMPLETED");
        event.setUserEmail(null);
        event.setUserFirstName(null);
        event.setUserLastName(null);

        consumer.handlePaymentEvent(toJson(event), "payment-events", 0, 4L);

        verifyNoInteractions(emailService);
        verify(notificationService).saveNotificationOnly(
                eq(1L), eq("no-email@booking.com"), eq("User"), eq("Unknown"),
                eq("PAYMENT_COMPLETED"), anyString(), anyString(), eq("100"), eq("PAYMENT"), anyString());
    }

    @Test
    void handlePaymentEvent_paymentCompleted_blankEmail_savesPlaceholderNotification() {
        PaymentEvent event = baseEvent("PAYMENT_COMPLETED");
        event.setUserEmail("   ");

        consumer.handlePaymentEvent(toJson(event), "payment-events", 0, 5L);

        verify(notificationService).saveNotificationOnly(
                eq(1L), eq("no-email@booking.com"), anyString(), anyString(),
                eq("PAYMENT_COMPLETED"), anyString(), anyString(), eq("100"), eq("PAYMENT"), anyString());
    }

    @Test
    void handlePaymentEvent_paymentCompleted_saveFails_doesNotPropagate() {
        when(emailService.sendBookingConfirmationEmail(any())).thenReturn(false);
        doThrow(new RuntimeException("db down"))
                .when(notificationService).saveNotificationOnly(anyLong(), anyString(), anyString(),
                        anyString(), anyString(), anyString(), anyString(), anyString(), anyString(), anyString());

        assertDoesNotThrow(() ->
                consumer.handlePaymentEvent(toJson(baseEvent("PAYMENT_COMPLETED")), "payment-events", 0, 6L));
    }

    @Test
    void handlePaymentEvent_unknownType_doesNothing() {
        consumer.handlePaymentEvent(toJson(baseEvent("PAYMENT_REFUNDED")), "payment-events", 0, 7L);

        verifyNoInteractions(notificationService, emailService);
    }

    @Test
    void handlePaymentEvent_invalidJson_doesNotThrow() {
        assertDoesNotThrow(() ->
                consumer.handlePaymentEvent("garbage", "payment-events", 0, 8L));
    }

    @Test
    void handlePaymentEvent_paymentCompleted_nullOptionalFields_usesDefaults() {
        PaymentEvent event = baseEvent("PAYMENT_COMPLETED");
        event.setCurrency(null);
        event.setPaymentMethod(null);
        event.setTransactionId(null);
        event.setPaymentStatus(null);
        event.setPaymentDate(null);
        event.setBookingId(null);

        when(emailService.sendBookingConfirmationEmail(any())).thenReturn(true);

        consumer.handlePaymentEvent(toJson(event), "payment-events", 0, 9L);

        ArgumentCaptor<com.booking.notification_service.dto.BookingNotificationRequest> captor =
                ArgumentCaptor.forClass(com.booking.notification_service.dto.BookingNotificationRequest.class);
        verify(emailService).sendBookingConfirmationEmail(captor.capture());

        var request = captor.getValue();
        assertEquals("USD", request.getCurrency());
        assertEquals("Credit Card", request.getPaymentMethod());
        assertEquals("COMPLETED", request.getPaymentStatus());
        assertNotNull(request.getPaymentDate());
        assertNotNull(request.getBookingDate());
        assertEquals("Hotel Booking", request.getHotelName());
    }
}
