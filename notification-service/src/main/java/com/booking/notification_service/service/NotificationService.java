package com.booking.notification_service.service;

import com.booking.notification_service.dto.NotificationRequest;
import com.booking.notification_service.dto.NotificationResponse;
import com.booking.notification_service.entity.Notification;
import com.booking.notification_service.entity.NotificationStatus;
import com.booking.notification_service.repository.NotificationRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;
import java.util.stream.StreamSupport;

@Service
@RequiredArgsConstructor
@Slf4j
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final EmailService emailService;

    @Value("${notification.retry.max-attempts:3}")
    private int maxRetries;

    @Value("${notification.retry.delay-ms:5000}")
    private long retryDelayMs;

    public NotificationResponse sendNotification(Long userId, String userEmail, String userFirstName, 
                                               String userLastName, String type, String subject, 
                                               String content, String bookingId, String bookingType, 
                                               String bookingDetails) {
        
        log.info("Creating notification for user ID: {} of type: {}", userId, type);
        
        Notification notification = Notification.builder()
                .id(UUID.randomUUID().toString())
                .userId(userId)
                .userEmail(userEmail)
                .userFirstName(userFirstName)
                .userLastName(userLastName)
                .type(type)
                .subject(subject)
                .content(content)
                .bookingId(bookingId)
                .bookingType(bookingType)
                .bookingDetails(bookingDetails)
                .status(NotificationStatus.PENDING)
                .createdAt(LocalDateTime.now())
                .retryCount(0)
                .maxRetries(maxRetries)
                .build();
        
        Notification savedNotification = notificationRepository.save(notification);

        sendEmailAsync(savedNotification);
        
        return mapToNotificationResponse(savedNotification);
    }

    public NotificationResponse sendNotification(NotificationRequest request) {
        log.info("Creating notification from request for user ID: {}", request.getUserId());
        
        Notification notification = Notification.builder()
                .id(UUID.randomUUID().toString())
                .userId(request.getUserId())
                .userEmail(request.getUserEmail())
                .userFirstName(request.getUserFirstName())
                .userLastName(request.getUserLastName())
                .type(request.getType())
                .subject(request.getSubject())
                .content(request.getContent())
                .bookingId(request.getBookingId())
                .bookingType(request.getBookingType())
                .bookingDetails(request.getBookingDetails())
                .status(NotificationStatus.PENDING)
                .createdAt(LocalDateTime.now())
                .retryCount(0)
                .maxRetries(maxRetries)
                .build();
        
        Notification savedNotification = notificationRepository.save(notification);

        sendEmailAsync(savedNotification);
        
        return mapToNotificationResponse(savedNotification);
    }

    public NotificationResponse saveNotificationOnly(Long userId, String userEmail, String userFirstName, 
                                                   String userLastName, String type, String subject, 
                                                   String content, String bookingId, String bookingType, 
                                                   String bookingDetails) {
        
        log.info("Saving notification to database only for user ID: {} of type: {}", userId, type);
        
        Notification notification = Notification.builder()
                .id(UUID.randomUUID().toString())
                .userId(userId)
                .userEmail(userEmail)
                .userFirstName(userFirstName)
                .userLastName(userLastName)
                .type(type)
                .subject(subject)
                .content(content)
                .bookingId(bookingId)
                .bookingType(bookingType)
                .bookingDetails(bookingDetails)
                .status(NotificationStatus.SENT)
                .createdAt(LocalDateTime.now())
                .sentAt(LocalDateTime.now())
                .retryCount(0)
                .maxRetries(maxRetries)
                .build();
        
        Notification savedNotification = notificationRepository.save(notification);
        log.info("Notification saved to database for user ID: {}", userId);
        
        return mapToNotificationResponse(savedNotification);
    }

    @Async
    public void sendEmailAsync(Notification notification) {
        log.info("Sending email asynchronously for notification ID: {}", notification.getId());
        
        try {
            boolean emailSent = emailService.sendStyledEmail(
                notification.getUserEmail(),
                notification.getSubject(),
                notification.getContent()
            );
            
            if (emailSent) {
                notification.setStatus(NotificationStatus.SENT);
                notification.setSentAt(LocalDateTime.now());
                notification.setErrorMessage(null);
                log.info("Email sent successfully for notification ID: {}", notification.getId());
            } else {
                handleEmailFailure(notification, "Failed to send email");
            }
            
        } catch (Exception e) {
            log.error("Error sending email for notification ID: {}", notification.getId(), e);
            handleEmailFailure(notification, e.getMessage());
        }
        
        notificationRepository.save(notification);
    }

    private void handleEmailFailure(Notification notification, String errorMessage) {
        log.warn("Email sending failed for notification ID: {} - {}", notification.getId(), errorMessage);
        
        notification.setRetryCount(notification.getRetryCount() + 1);
        notification.setErrorMessage(errorMessage);
        
        if (notification.getRetryCount() >= notification.getMaxRetries()) {
            notification.setStatus(NotificationStatus.FAILED);
            log.error("Notification ID: {} failed after {} retries", notification.getId(), notification.getRetryCount());
        } else {
            notification.setStatus(NotificationStatus.RETRYING);
            notification.setScheduledFor(LocalDateTime.now().plusSeconds(retryDelayMs / 1000));
            log.info("Notification ID: {} scheduled for retry {} of {}", 
                    notification.getId(), notification.getRetryCount(), notification.getMaxRetries());
        }
    }

    public List<NotificationResponse> getNotificationsByUserId(Long userId) {
        log.info("Getting notifications for user ID: {}", userId);
        
        Iterable<Notification> notifications = notificationRepository.findByUserId(userId);
        return StreamSupport.stream(notifications.spliterator(), false)
                .map(this::mapToNotificationResponse)
                .collect(Collectors.toList());
    }

    public List<NotificationResponse> getNotificationsByStatus(NotificationStatus status) {
        log.info("Getting notifications by status: {}", status);
        
        Iterable<Notification> notifications = notificationRepository.findByStatus(status.name());
        return StreamSupport.stream(notifications.spliterator(), false)
                .map(this::mapToNotificationResponse)
                .collect(Collectors.toList());
    }

    public List<NotificationResponse> getNotificationsByType(String type) {
        log.info("Getting notifications by type: {}", type);
        
        Iterable<Notification> notifications = notificationRepository.findByType(type);
        return StreamSupport.stream(notifications.spliterator(), false)
                .map(this::mapToNotificationResponse)
                .collect(Collectors.toList());
    }

    public void markNotificationAsRead(String notificationId) {
        log.info("Marking notification as read: {}", notificationId);

        Notification notification = notificationRepository.findById(notificationId)
                .orElseThrow(() -> new IllegalArgumentException("Notification not found"));

        notification.setRead(true);
        notification.setReadAt(LocalDateTime.now());

        notificationRepository.save(notification);
    }

    public long getUnreadCount(Long userId) {
        return notificationRepository.findByUserIdAndRead(userId, false).size();
    }

    public NotificationResponse getNotificationById(String id) {
        log.info("Getting notification by ID: {}", id);
        
        Notification notification = notificationRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Notification not found"));
        
        return mapToNotificationResponse(notification);
    }

    public void retryFailedNotifications() {
        log.info("Retrying failed notifications");
        
        Iterable<Notification> failedNotifications = notificationRepository.findByStatus(NotificationStatus.RETRYING.name());
        
        for (Notification notification : failedNotifications) {
            if (notification.getScheduledFor() != null && 
                notification.getScheduledFor().isBefore(LocalDateTime.now())) {
                
                log.info("Retrying notification ID: {}", notification.getId());
                sendEmailAsync(notification);
            }
        }
    }

    public void markNotificationAsSent(String notificationId) {
        log.info("Marking notification as sent: {}", notificationId);
        
        Notification notification = notificationRepository.findById(notificationId)
                .orElseThrow(() -> new IllegalArgumentException("Notification not found"));
        
        notification.setStatus(NotificationStatus.SENT);
        notification.setSentAt(LocalDateTime.now());
        notification.setErrorMessage(null);
        
        notificationRepository.save(notification);
    }

    private NotificationResponse mapToNotificationResponse(Notification notification) {
        return NotificationResponse.builder()
                .id(notification.getId())
                .userId(notification.getUserId())
                .userEmail(notification.getUserEmail())
                .userFirstName(notification.getUserFirstName())
                .userLastName(notification.getUserLastName())
                .type(notification.getType())
                .subject(notification.getSubject())
                .content(notification.getContent())
                .bookingId(notification.getBookingId())
                .bookingType(notification.getBookingType())
                .bookingDetails(notification.getBookingDetails())
                .status(notification.getStatus())
                .errorMessage(notification.getErrorMessage())
                .read(notification.getRead())
                .readAt(notification.getReadAt())
                .createdAt(notification.getCreatedAt())
                .sentAt(notification.getSentAt())
                .scheduledFor(notification.getScheduledFor())
                .retryCount(notification.getRetryCount())
                .maxRetries(notification.getMaxRetries())
                .build();
    }
}


