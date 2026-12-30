package com.booking.order_service.dto;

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
public class CreateBookingRequest {

    private String bookingType;

    private Long hotelId;
    private String hotelName;
    private String roomType;
    private String roomNumber;
    private Long roomId;
    private LocalDateTime checkInDate;
    private LocalDateTime checkOutDate;

    private BigDecimal price;

    @Builder.Default
    private String currency = "USD";

    @Builder.Default
    private Integer passengerCount = 1;

    private Long clientId;
}
