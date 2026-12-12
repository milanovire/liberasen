package com.booking.notification_service.dto;

import com.booking.notification_service.entity.NotificationStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class NotificationResponse {
    
    private String id;
    private Long userId;
    private String userEmail;
    private String userFirstName;
    private String userLastName;
    private String type;
    private String subject;
    private String content;
    private String bookingId;
    private String bookingType;
    private String bookingDetails;
    private NotificationStatus status;
    private String errorMessage;
    private Boolean read;
    private LocalDateTime readAt;
    private LocalDateTime createdAt;
    private LocalDateTime sentAt;
    private LocalDateTime scheduledFor;
    private Integer retryCount;
    private Integer maxRetries;
}


