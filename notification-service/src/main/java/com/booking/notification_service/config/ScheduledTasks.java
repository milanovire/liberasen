package com.booking.notification_service.config;

import com.booking.notification_service.service.NotificationService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
@Slf4j
public class ScheduledTasks {

    private final NotificationService notificationService;

    @Scheduled(fixedRate = 30000)
    public void retryFailedNotifications() {
        log.debug("Running scheduled task to retry failed notifications");
        try {
            notificationService.retryFailedNotifications();
        } catch (Exception e) {
            log.error("Error in scheduled retry task", e);
        }
    }
}


