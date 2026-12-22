package com.booking.booking_service.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Max;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CreateHotelRequest {
    
    @NotBlank(message = "Hotel name is required")
    private String name;
    
    private String address;

    private String city;

    private String country;
    
    private String description;
    
    @Min(value = 0, message = "Rating must be at least 0")
    @Max(value = 5, message = "Rating must be at most 5")
    private Double rating;
    
    @Min(value = 1, message = "Star rating must be at least 1")
    @Max(value = 5, message = "Star rating must be at most 5")
    private Integer starRating;
    
    private String amenities;
    private String photos;
    private String contactPhone;
    private String contactEmail;
    private String website;
    private String checkInTime;
    private String checkOutTime;
    private String policies;
    private Long managerId;
    private com.booking.booking_service.entity.HotelStatus status;
}














































