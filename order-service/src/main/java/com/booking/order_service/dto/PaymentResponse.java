package com.booking.order_service.dto;

import com.booking.order_service.entity.PaymentStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PaymentResponse {
    
    private Long orderId;
    private String transactionId;
    private PaymentStatus paymentStatus;
    private String paymentReference;
    private LocalDateTime paymentDate;
    private String failureReason;
    private String message;
    private Boolean success;
}


