package com.booking.order_service.dto;

import com.booking.order_service.entity.PaymentStatus;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class UpdateOrderStatusRequest {
    @NotNull(message = "Status is required")
    private PaymentStatus status;
}



















