package com.booking.notification_service.entity;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.redis.core.RedisHash;

import java.time.LocalDateTime;

@RedisHash("notification")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Notification {
    
    @Id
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

    @Builder.Default
    private Boolean read = false;
    private LocalDateTime readAt;
    
    private LocalDateTime createdAt;
    private LocalDateTime sentAt;
    private LocalDateTime scheduledFor;
    
    private Integer retryCount;
    private Integer maxRetries;
}


