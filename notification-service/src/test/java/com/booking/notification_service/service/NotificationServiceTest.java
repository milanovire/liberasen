package com.booking.notification_service.service;

import com.booking.notification_service.dto.NotificationRequest;
import com.booking.notification_service.dto.NotificationResponse;
import com.booking.notification_service.entity.Notification;
import com.booking.notification_service.entity.NotificationStatus;
import com.booking.notification_service.repository.NotificationRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class NotificationServiceTest {

    @Mock
    private NotificationRepository notificationRepository;

    @Mock
    private EmailService emailService;

    @InjectMocks
    private NotificationService notificationService;

    @BeforeEach
    void setUp() {
        ReflectionTestUtils.setField(notificationService, "maxRetries", 3);
        ReflectionTestUtils.setField(notificationService, "retryDelayMs", 5000L);
        lenient().when(notificationRepository.save(any(Notification.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));
    }

    private Notification sampleNotification() {
        return Notification.builder()
                .id("notif-1")
                .userId(1L)
                .userEmail("user@example.com")
                .userFirstName("John")
                .userLastName("Doe")
                .type("BOOKING_CREATED")
                .subject("Booking Confirmation")
                .content("Your booking was created")
                .bookingId("b-1")
                .bookingType("HOTEL")
                .bookingDetails("details")
                .status(NotificationStatus.PENDING)
                .createdAt(LocalDateTime.now())
                .retryCount(0)
                .maxRetries(3)
                .build();
    }

    @Test
    void sendNotification_withParameters_savesAndReturnsResponse() {
        when(emailService.sendStyledEmail(anyString(), anyString(), anyString())).thenReturn(true);

        NotificationResponse response = notificationService.sendNotification(
                1L, "user@example.com", "John", "Doe", "BOOKING_CREATED",
                "Subject", "Content", "b-1", "HOTEL", "details");

        ArgumentCaptor<Notification> captor = ArgumentCaptor.forClass(Notification.class);
        verify(notificationRepository, atLeastOnce()).save(captor.capture());

        Notification saved = captor.getAllValues().get(0);
        assertNotNull(saved.getId());
        assertEquals(1L, saved.getUserId());
        assertEquals(3, saved.getMaxRetries());

        assertEquals(saved.getId(), response.getId());
        assertEquals("Subject", response.getSubject());
        assertEquals("BOOKING_CREATED", response.getType());
        assertEquals(NotificationStatus.SENT, response.getStatus());
        verify(notificationRepository, times(2)).save(any(Notification.class));
    }

    @Test
    void sendNotification_withRequest_savesAndReturnsResponse() {
        NotificationRequest request = NotificationRequest.builder()
                .userId(2L)
                .userEmail("jane@example.com")
                .userFirstName("Jane")
                .userLastName("Smith")
                .type("PAYMENT_FAILED")
                .subject("Payment Failed")
                .content("Payment failed")
                .bookingId("b-2")
                .bookingType("FLIGHT")
                .bookingDetails("flight details")
                .build();

        NotificationResponse response = notificationService.sendNotification(request);

        assertEquals("PAYMENT_FAILED", response.getType());
        assertEquals("jane@example.com", response.getUserEmail());
        assertEquals("Payment Failed", response.getSubject());
        verify(notificationRepository, atLeastOnce()).save(any(Notification.class));
    }

    @Test
    void saveNotificationOnly_savesWithSentStatus() {
        NotificationResponse response = notificationService.saveNotificationOnly(
                3L, "bob@example.com", "Bob", "Brown", "REMINDER",
                "Reminder", "Content", "b-3", "TAXI", "details");

        ArgumentCaptor<Notification> captor = ArgumentCaptor.forClass(Notification.class);
        verify(notificationRepository).save(captor.capture());

        Notification saved = captor.getValue();
        assertEquals(NotificationStatus.SENT, saved.getStatus());
        assertNotNull(saved.getSentAt());
        assertEquals(NotificationStatus.SENT, response.getStatus());
        verifyNoInteractions(emailService);
    }

    @Test
    void sendEmailAsync_emailSent_marksNotificationAsSent() {
        Notification notification = sampleNotification();
        when(emailService.sendStyledEmail(anyString(), anyString(), anyString())).thenReturn(true);

        notificationService.sendEmailAsync(notification);

        assertEquals(NotificationStatus.SENT, notification.getStatus());
        assertNotNull(notification.getSentAt());
        assertNull(notification.getErrorMessage());
        verify(notificationRepository).save(notification);
    }

    @Test
    void sendEmailAsync_emailNotSent_schedulesRetry() {
        Notification notification = sampleNotification();
        when(emailService.sendStyledEmail(anyString(), anyString(), anyString())).thenReturn(false);

        notificationService.sendEmailAsync(notification);

        assertEquals(NotificationStatus.RETRYING, notification.getStatus());
        assertEquals(1, notification.getRetryCount());
        assertEquals("Failed to send email", notification.getErrorMessage());
        assertNotNull(notification.getScheduledFor());
        verify(notificationRepository).save(notification);
    }

    @Test
    void sendEmailAsync_maxRetriesReached_marksFailed() {
        Notification notification = sampleNotification();
        notification.setRetryCount(2);
        when(emailService.sendStyledEmail(anyString(), anyString(), anyString())).thenReturn(false);

        notificationService.sendEmailAsync(notification);

        assertEquals(NotificationStatus.FAILED, notification.getStatus());
        assertEquals(3, notification.getRetryCount());
        verify(notificationRepository).save(notification);
    }

    @Test
    void sendEmailAsync_exceptionThrown_schedulesRetry() {
        Notification notification = sampleNotification();
        when(emailService.sendStyledEmail(anyString(), anyString(), anyString()))
                .thenThrow(new RuntimeException("SMTP down"));

        notificationService.sendEmailAsync(notification);

        assertEquals(NotificationStatus.RETRYING, notification.getStatus());
        assertEquals(1, notification.getRetryCount());
        assertEquals("SMTP down", notification.getErrorMessage());
        verify(notificationRepository).save(notification);
    }

    @Test
    void getNotificationsByUserId_returnsMappedList() {
        when(notificationRepository.findByUserId(1L)).thenReturn(List.of(sampleNotification()));

        List<NotificationResponse> result = notificationService.getNotificationsByUserId(1L);

        assertEquals(1, result.size());
        assertEquals("notif-1", result.get(0).getId());
        assertEquals("user@example.com", result.get(0).getUserEmail());
    }

    @Test
    void getNotificationsByStatus_returnsMappedList() {
        when(notificationRepository.findByStatus(NotificationStatus.SENT))
                .thenReturn(List.of(sampleNotification()));

        List<NotificationResponse> result =
                notificationService.getNotificationsByStatus(NotificationStatus.SENT);

        assertEquals(1, result.size());
    }

    @Test
    void getNotificationsByType_returnsMappedList() {
        when(notificationRepository.findByType("BOOKING_CREATED"))
                .thenReturn(List.of(sampleNotification()));

        List<NotificationResponse> result = notificationService.getNotificationsByType("BOOKING_CREATED");

        assertEquals(1, result.size());
    }

    @Test
    void markNotificationAsRead_existingNotification_marksRead() {
        Notification notification = sampleNotification();
        when(notificationRepository.findById("notif-1")).thenReturn(Optional.of(notification));

        notificationService.markNotificationAsRead("notif-1");

        assertTrue(notification.getRead());
        assertNotNull(notification.getReadAt());
        verify(notificationRepository).save(notification);
    }

    @Test
    void markNotificationAsRead_notFound_throwsException() {
        when(notificationRepository.findById("missing")).thenReturn(Optional.empty());

        assertThrows(IllegalArgumentException.class,
                () -> notificationService.markNotificationAsRead("missing"));
    }

    @Test
    void getUnreadCount_returnsUnreadCount() {
        when(notificationRepository.findByUserIdAndRead(1L, false))
                .thenReturn(List.of(sampleNotification(), sampleNotification()));

        assertEquals(2, notificationService.getUnreadCount(1L));
    }

    @Test
    void getNotificationById_found_returnsResponse() {
        when(notificationRepository.findById("notif-1")).thenReturn(Optional.of(sampleNotification()));

        NotificationResponse response = notificationService.getNotificationById("notif-1");

        assertEquals("notif-1", response.getId());
        assertEquals("Booking Confirmation", response.getSubject());
    }

    @Test
    void getNotificationById_notFound_throwsException() {
        when(notificationRepository.findById("missing")).thenReturn(Optional.empty());

        assertThrows(IllegalArgumentException.class,
                () -> notificationService.getNotificationById("missing"));
    }

    @Test
    void retryFailedNotifications_dueNotifications_areRetried() {
        Notification due = sampleNotification();
        due.setStatus(NotificationStatus.RETRYING);
        due.setScheduledFor(LocalDateTime.now().minusMinutes(1));
        when(notificationRepository.findByStatus(NotificationStatus.RETRYING))
                .thenReturn(List.of(due));
        when(emailService.sendStyledEmail(anyString(), anyString(), anyString())).thenReturn(true);

        notificationService.retryFailedNotifications();

        verify(emailService).sendStyledEmail(anyString(), anyString(), anyString());
        verify(notificationRepository, atLeastOnce()).save(due);
    }

    @Test
    void retryFailedNotifications_notDueOrNoSchedule_areSkipped() {
        Notification future = sampleNotification();
        future.setStatus(NotificationStatus.RETRYING);
        future.setScheduledFor(LocalDateTime.now().plusMinutes(10));

        Notification noSchedule = sampleNotification();
        noSchedule.setId("notif-2");
        noSchedule.setStatus(NotificationStatus.RETRYING);
        noSchedule.setScheduledFor(null);

        when(notificationRepository.findByStatus(NotificationStatus.RETRYING))
                .thenReturn(List.of(future, noSchedule));

        notificationService.retryFailedNotifications();

        verifyNoInteractions(emailService);
    }

    @Test
    void markNotificationAsSent_existingNotification_marksSent() {
        Notification notification = sampleNotification();
        notification.setStatus(NotificationStatus.FAILED);
        notification.setErrorMessage("boom");
        when(notificationRepository.findById("notif-1")).thenReturn(Optional.of(notification));

        notificationService.markNotificationAsSent("notif-1");

        assertEquals(NotificationStatus.SENT, notification.getStatus());
        assertNotNull(notification.getSentAt());
        assertNull(notification.getErrorMessage());
        verify(notificationRepository).save(notification);
    }

    @Test
    void markNotificationAsSent_notFound_throwsException() {
        when(notificationRepository.findById("missing")).thenReturn(Optional.empty());

        assertThrows(IllegalArgumentException.class,
                () -> notificationService.markNotificationAsSent("missing"));
    }
}
