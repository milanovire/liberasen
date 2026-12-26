package com.booking.booking_service.dto;

import com.booking.booking_service.entity.BookingStatus;
import com.booking.booking_service.entity.BookingType;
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
public class BookingResponse {
    
    private Long id;
    private Long userId;
    private BookingType bookingType;
    private BookingStatus status;
    private LocalDateTime bookingDate;
    private LocalDateTime holdExpiresAt;
    private LocalDateTime checkInDate;
    private LocalDateTime checkOutDate;
    private LocalDateTime departureDate;
    private LocalDateTime arrivalDate;
    private String originCity;
    private String destinationCity;
    private Long hotelId;
    private String hotelName;
    private String roomType;
    private String roomNumber;
    private Long roomId;
    private String travelerFirstName;
    private String travelerLastName;
    private String travelerEmail;
    private String travelerPhone;
    private String flightNumber;
    private String airline;
    private String taxiPickupAddress;
    private String taxiDestinationAddress;
    private BigDecimal price;
    private String currency;
    private Integer passengerCount;
    private String specialRequests;
    private Long travelAgentId;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}


