package com.booking.notification_service.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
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
@JsonIgnoreProperties(ignoreUnknown = true)
public class PaymentEvent {
    
    private Long orderId;
    private Long bookingId;
    private Long userId;
    private String userEmail;
    private String userFirstName;
    private String userLastName;
    private BigDecimal amount;
    private String currency;

    @JsonProperty("paymentStatus")
    private Object paymentStatus;
    
    private String paymentMethod;
    private String transactionId;
    private String paymentReference;
    private LocalDateTime paymentDate;
    private String failureReason;
    private LocalDateTime eventTimestamp;
    private String eventType;

    public String getPaymentStatusString() {
        if (paymentStatus == null) {
            return "UNKNOWN";
        }
        return paymentStatus.toString();
    }
}


