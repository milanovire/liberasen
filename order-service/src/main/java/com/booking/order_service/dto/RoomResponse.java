package com.booking.order_service.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RoomResponse {
    private Long id;
    private String roomNumber;
    private String roomType;
    private String description;
    private BigDecimal pricePerNight;
    private String currency;
    private int maxOccupancy;
    private String amenities;
    private boolean available;
    private String imageUrl;
}

















