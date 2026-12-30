package com.booking.order_service.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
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
@JsonIgnoreProperties(ignoreUnknown = true)
public class BookingResponse {
    private Long id;
    private Long userId;
    private String bookingType;
    private String status;
    private LocalDateTime bookingDate;
    private LocalDateTime checkInDate;
    private LocalDateTime checkOutDate;
    private LocalDateTime departureDate;
    private LocalDateTime arrivalDate;
    private String originCity;
    private String destinationCity;
    private String hotelName;
    private String roomType;
    private String roomNumber;
    private String flightNumber;
    private String airline;
    private String taxiPickupAddress;
    private String taxiDestinationAddress;
    private BigDecimal price;
    private String currency;
    private Integer passengerCount;
    private String specialRequests;
    private Long travelAgentId;
}













