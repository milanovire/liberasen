package com.booking.order_service.dto;

import com.booking.order_service.validation.HotelExists;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Future;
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
public class CreateHotelOrderRequest {
    
    @NotNull(message = "Hotel ID is required")
    @Positive(message = "Hotel ID must be positive")
    @HotelExists(message = "Hotel does not exist")
    private Long hotelId;
    
    @NotNull(message = "Room ID is required")
    @Positive(message = "Room ID must be positive")
    private Long roomId;

    @NotNull(message = "Number of nights is required")
    @Positive(message = "Number of nights must be positive")
    private Integer numberOfNights;

    @Builder.Default
    private String currency = "USD";
    
    @Builder.Default
    private String paymentMethod = "CARD";

    public LocalDateTime getCheckInDate() {
        return LocalDateTime.now().plusDays(1).withHour(14).withMinute(0).withSecond(0).withNano(0);
    }
    
    public LocalDateTime getCheckOutDate() {
        return getCheckInDate().plusDays(numberOfNights).withHour(11).withMinute(0).withSecond(0).withNano(0);
    }

    public boolean isValidNumberOfNights() {
        return numberOfNights != null && numberOfNights > 0 && numberOfNights <= 30;
    }
}
