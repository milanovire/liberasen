package com.booking.notification_service.controller;

import com.booking.notification_service.dto.BookingNotificationRequest;
import com.booking.notification_service.dto.NotificationRequest;
import com.booking.notification_service.dto.NotificationResponse;
import com.booking.notification_service.entity.NotificationStatus;
import com.booking.notification_service.service.EmailService;
import com.booking.notification_service.service.NotificationService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/notifications")
@RequiredArgsConstructor
@Slf4j
public class NotificationController {

    private final NotificationService notificationService;
    private final EmailService emailService;

    @PostMapping
    public ResponseEntity<NotificationResponse> createNotification(@Valid @RequestBody NotificationRequest request) {
        log.info("Creating notification request for user ID: {}", request.getUserId());
        NotificationResponse response = notificationService.sendNotification(request);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/{id}")
    public ResponseEntity<NotificationResponse> getNotificationById(@PathVariable String id) {
        log.info("Getting notification by ID: {}", id);
        NotificationResponse response = notificationService.getNotificationById(id);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/user/{userId}")
    public ResponseEntity<List<NotificationResponse>> getNotificationsByUserId(@PathVariable Long userId) {
        log.info("Getting notifications for user ID: {}", userId);
        List<NotificationResponse> response = notificationService.getNotificationsByUserId(userId);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/status/{status}")
    public ResponseEntity<List<NotificationResponse>> getNotificationsByStatus(@PathVariable NotificationStatus status) {
        log.info("Getting notifications by status: {}", status);
        List<NotificationResponse> response = notificationService.getNotificationsByStatus(status);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/type/{type}")
    public ResponseEntity<List<NotificationResponse>> getNotificationsByType(@PathVariable String type) {
        log.info("Getting notifications by type: {}", type);
        List<NotificationResponse> response = notificationService.getNotificationsByType(type);
        return ResponseEntity.ok(response);
    }

    @PutMapping("/{id}/mark-sent")
    public ResponseEntity<Void> markNotificationAsSent(@PathVariable String id) {
        log.info("Marking notification as sent: {}", id);
        notificationService.markNotificationAsSent(id);
        return ResponseEntity.ok().build();
    }

    @PutMapping("/{id}/read")
    public ResponseEntity<Void> markNotificationAsRead(@PathVariable String id) {
        log.info("Marking notification as read: {}", id);
        notificationService.markNotificationAsRead(id);
        return ResponseEntity.ok().build();
    }

    @GetMapping("/user/{userId}/unread-count")
    public ResponseEntity<Long> getUnreadCount(@PathVariable Long userId) {
        log.info("Getting unread notification count for user ID: {}", userId);
        return ResponseEntity.ok(notificationService.getUnreadCount(userId));
    }

    @PostMapping("/retry-failed")
    public ResponseEntity<Void> retryFailedNotifications() {
        log.info("Retrying failed notifications");
        notificationService.retryFailedNotifications();
        return ResponseEntity.ok().build();
    }

    @PostMapping("/booking-confirmation")
    public ResponseEntity<String> sendBookingConfirmation(@Valid @RequestBody BookingNotificationRequest request) {
        log.info("Sending booking confirmation email to: {} for booking type: {}", 
                request.getUserEmail(), request.getBookingType());
        
        try {
            boolean success = emailService.sendBookingConfirmationEmail(request);
            
            if (success) {
                log.info("Booking confirmation email sent successfully to: {}", request.getUserEmail());
                return ResponseEntity.ok("Booking confirmation email sent successfully");
            } else {
                log.error("Failed to send booking confirmation email to: {}", request.getUserEmail());
                return ResponseEntity.internalServerError()
                        .body("Failed to send booking confirmation email");
            }
        } catch (Exception e) {
            log.error("Error sending booking confirmation email to: {}", request.getUserEmail(), e);
            return ResponseEntity.internalServerError()
                    .body("Error sending booking confirmation email: " + e.getMessage());
        }
    }
}


