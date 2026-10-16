package com.booking.booking_service.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CountryResponse {
    private String country;
    private String city;
    private Double averageRating;
    private Integer hotelCount;
    private String image;
    private String description;
}

































