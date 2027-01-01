package com.booking.notification_service.config;

import com.booking.notification_service.service.NotificationService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ScheduledTasksTest {

    @Mock
    private NotificationService notificationService;

    @InjectMocks
    private ScheduledTasks scheduledTasks;

    @Test
    void retryFailedNotifications_delegatesToService() {
        scheduledTasks.retryFailedNotifications();

        verify(notificationService).retryFailedNotifications();
    }

    @Test
    void retryFailedNotifications_serviceThrows_exceptionIsSwallowed() {
        doThrow(new RuntimeException("boom")).when(notificationService).retryFailedNotifications();

        assertDoesNotThrow(() -> scheduledTasks.retryFailedNotifications());
    }
}
