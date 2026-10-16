package com.booking.booking_service.dto;

import jakarta.validation.constraints.Positive;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UpdateRoomRequest {
    
    private String roomType;
    private String roomNumber;
    
    @Positive(message = "Price must be positive")
    private BigDecimal pricePerNight;
    
    private String currency;
    
    @Positive(message = "Max occupancy must be positive")
    private Integer maxOccupancy;
    
    private String description;
    private String amenities;
    private String photos; 
    private Boolean isAvailable;
}














































