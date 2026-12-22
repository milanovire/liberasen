package com.booking.booking_service.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class HotelResponse {
    
    private Long id;
    private String name;
    private String address;
    private String city;
    private String country;
    private String description;
    private Double rating;
    private Integer starRating;
    private String amenities;
    private String photos;
    private String contactPhone;
    private String contactEmail;
    private String website;
    private String checkInTime;
    private String checkOutTime;
    private String policies;
    private com.booking.booking_service.entity.HotelStatus status;
    private Long managerId;
    private String reviewNotes;
    private Boolean isActive;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}


