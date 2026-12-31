package com.booking.notification_service;

import com.booking.notification_service.entity.Notification;
import com.booking.notification_service.repository.NotificationRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;


@Component
@RequiredArgsConstructor
@Slf4j
public class RedisReindexRunner implements CommandLineRunner {

    private final NotificationRepository notificationRepository;

    @Override
    public void run(String... args) {
        long count = 0;
        for (Notification notification : notificationRepository.findAll()) {
            notificationRepository.save(notification);
            count++;
        }
        if (count > 0) {
            log.info("Reindexed {} existing notifications in Redis", count);
        }
    }
}
