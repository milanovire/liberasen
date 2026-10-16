package com.booking.order_service.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CreateHotelRequest {
    
    @NotBlank(message = "Hotel name is required")
    private String name;
    
    @NotBlank(message = "Hotel description is required")
    private String description;
    
    @NotBlank(message = "Hotel address is required")
    private String address;
    
    @NotBlank(message = "Hotel city is required")
    private String city;
    
    @NotBlank(message = "Hotel country is required")
    private String country;
    
    @NotNull(message = "Hotel rating is required")
    @DecimalMin(value = "0.0", message = "Rating must be at least 0.0")
    @DecimalMax(value = "5.0", message = "Rating must be at most 5.0")
    private BigDecimal rating;
    
    private String imageUrl;
    
    @Builder.Default
    private boolean available = true;
}
















