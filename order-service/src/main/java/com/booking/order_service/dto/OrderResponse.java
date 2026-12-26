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
public class OrderResponse {
    
    private Long id;
    private Long bookingId;
    private Long userId;
    private Long travelAgentId;
    private BigDecimal amount;
    private String currency;
    private PaymentStatus paymentStatus;
    private String paymentMethod;
    private String transactionId;
    private String paymentReference;
    private LocalDateTime paymentDate;
    private String failureReason;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}


