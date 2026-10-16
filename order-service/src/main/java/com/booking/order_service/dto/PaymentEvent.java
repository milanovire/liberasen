package com.booking.order_service.dto;

import com.booking.order_service.entity.PaymentStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PaymentEvent {
    
    private Long orderId;
    private Long bookingId;
    private Long userId;
    private String userEmail;
    private String userFirstName;
    private String userLastName;
    private BigDecimal amount;
    private String currency;
    private PaymentStatus paymentStatus;
    private String paymentMethod;
    private String transactionId;
    private String paymentReference;
    private LocalDateTime paymentDate;
    private String failureReason;
    private LocalDateTime eventTimestamp;
    private String eventType;
}


