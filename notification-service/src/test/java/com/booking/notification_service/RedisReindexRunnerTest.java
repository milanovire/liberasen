package com.booking.notification_service;

import com.booking.notification_service.entity.Notification;
import com.booking.notification_service.entity.NotificationStatus;
import com.booking.notification_service.repository.NotificationRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.List;

import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class RedisReindexRunnerTest {

    @Mock
    private NotificationRepository notificationRepository;

    @InjectMocks
    private RedisReindexRunner runner;

    @Test
    void run_withExistingNotifications_reSavesAll() {
        Notification n1 = Notification.builder().id("n-1").userId(1L)
                .status(NotificationStatus.SENT).createdAt(LocalDateTime.now()).build();
        Notification n2 = Notification.builder().id("n-2").userId(2L)
                .status(NotificationStatus.PENDING).createdAt(LocalDateTime.now()).build();

        when(notificationRepository.findAll()).thenReturn(List.of(n1, n2));

        runner.run();

        verify(notificationRepository).save(n1);
        verify(notificationRepository).save(n2);
        verify(notificationRepository, times(2)).save(any(Notification.class));
    }

    @Test
    void run_withNoNotifications_doesNothing() {
        when(notificationRepository.findAll()).thenReturn(List.of());

        runner.run();

        verify(notificationRepository, never()).save(any(Notification.class));
    }
}
