package com.booking.notification_service.controller;

import com.booking.notification_service.dto.BookingNotificationRequest;
import com.booking.notification_service.dto.NotificationRequest;
import com.booking.notification_service.dto.NotificationResponse;
import com.booking.notification_service.entity.NotificationStatus;
import com.booking.notification_service.service.EmailService;
import com.booking.notification_service.service.NotificationService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class NotificationControllerTest {

    @Mock
    private NotificationService notificationService;

    @Mock
    private EmailService emailService;

    @InjectMocks
    private NotificationController controller;

    private NotificationResponse sampleResponse() {
        return NotificationResponse.builder()
                .id("n-1")
                .userId(1L)
                .type("BOOKING_CREATED")
                .subject("Subject")
                .build();
    }

    @Test
    void createNotification_returnsOkWithResponse() {
        NotificationRequest request = NotificationRequest.builder().userId(1L).build();
        when(notificationService.sendNotification(any(NotificationRequest.class)))
                .thenReturn(sampleResponse());

        ResponseEntity<NotificationResponse> response = controller.createNotification(request);

        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertEquals("n-1", response.getBody().getId());
    }

    @Test
    void getNotificationById_returnsOk() {
        when(notificationService.getNotificationById("n-1")).thenReturn(sampleResponse());

        ResponseEntity<NotificationResponse> response = controller.getNotificationById("n-1");

        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertEquals("n-1", response.getBody().getId());
    }

    @Test
    void getNotificationsByUserId_returnsOk() {
        when(notificationService.getNotificationsByUserId(1L)).thenReturn(List.of(sampleResponse()));

        ResponseEntity<List<NotificationResponse>> response = controller.getNotificationsByUserId(1L);

        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertEquals(1, response.getBody().size());
    }

    @Test
    void getNotificationsByStatus_returnsOk() {
        when(notificationService.getNotificationsByStatus(NotificationStatus.SENT))
                .thenReturn(List.of(sampleResponse()));

        ResponseEntity<List<NotificationResponse>> response =
                controller.getNotificationsByStatus(NotificationStatus.SENT);

        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertEquals(1, response.getBody().size());
    }

    @Test
    void getNotificationsByType_returnsOk() {
        when(notificationService.getNotificationsByType("BOOKING_CREATED"))
                .thenReturn(List.of(sampleResponse()));

        ResponseEntity<List<NotificationResponse>> response =
                controller.getNotificationsByType("BOOKING_CREATED");

        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertEquals(1, response.getBody().size());
    }

    @Test
    void markNotificationAsSent_returnsOk() {
        ResponseEntity<Void> response = controller.markNotificationAsSent("n-1");

        assertEquals(HttpStatus.OK, response.getStatusCode());
        verify(notificationService).markNotificationAsSent("n-1");
    }

    @Test
    void markNotificationAsRead_returnsOk() {
        ResponseEntity<Void> response = controller.markNotificationAsRead("n-1");

        assertEquals(HttpStatus.OK, response.getStatusCode());
        verify(notificationService).markNotificationAsRead("n-1");
    }

    @Test
    void getUnreadCount_returnsOkWithCount() {
        when(notificationService.getUnreadCount(1L)).thenReturn(5L);

        ResponseEntity<Long> response = controller.getUnreadCount(1L);

        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertEquals(5L, response.getBody());
    }

    @Test
    void retryFailedNotifications_returnsOk() {
        ResponseEntity<Void> response = controller.retryFailedNotifications();

        assertEquals(HttpStatus.OK, response.getStatusCode());
        verify(notificationService).retryFailedNotifications();
    }

    @Test
    void sendBookingConfirmation_success_returnsOk() {
        when(emailService.sendBookingConfirmationEmail(any())).thenReturn(true);

        ResponseEntity<String> response = controller.sendBookingConfirmation(
                BookingNotificationRequest.builder().userEmail("u@e.com").bookingType("HOTEL").build());

        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertEquals("Booking confirmation email sent successfully", response.getBody());
    }

    @Test
    void sendBookingConfirmation_failure_returnsInternalError() {
        when(emailService.sendBookingConfirmationEmail(any())).thenReturn(false);

        ResponseEntity<String> response = controller.sendBookingConfirmation(
                BookingNotificationRequest.builder().userEmail("u@e.com").bookingType("HOTEL").build());

        assertEquals(HttpStatus.INTERNAL_SERVER_ERROR, response.getStatusCode());
        assertEquals("Failed to send booking confirmation email", response.getBody());
    }

    @Test
    void sendBookingConfirmation_exception_returnsInternalError() {
        when(emailService.sendBookingConfirmationEmail(any())).thenThrow(new RuntimeException("boom"));

        ResponseEntity<String> response = controller.sendBookingConfirmation(
                BookingNotificationRequest.builder().userEmail("u@e.com").bookingType("HOTEL").build());

        assertEquals(HttpStatus.INTERNAL_SERVER_ERROR, response.getStatusCode());
        assertTrue(response.getBody().contains("Error sending booking confirmation email"));
    }
}
