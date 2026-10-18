package com.booking.notification_service.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class NotificationRequest {
    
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
}


