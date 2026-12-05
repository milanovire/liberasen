package com.booking.booking_service.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RoomResponse {
    
    private Long id;
    private Long hotelId;
    private String roomType;
    private String roomNumber;
    private BigDecimal pricePerNight;
    private String currency;
    private Integer maxOccupancy;
    private String description;
    private String amenities;
    private String photos;
    private Boolean isAvailable;
    private Boolean onHold;
    private LocalDateTime holdExpiresAt;
    private List<Long> heldByUserIds;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}


