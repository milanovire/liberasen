package com.booking.booking_service.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class HotelSearchDocument {

    private Long id;
    private String name;
    private String address;
    private String city;
    private String country;
    private String description;
    private String amenities;
    private Integer starRating;
    private Double rating;
    private Boolean isActive;
}
