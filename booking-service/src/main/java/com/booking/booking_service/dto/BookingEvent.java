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
public class BookingEvent {
    
    private Long bookingId;
    private Long userId;
    private String userEmail;
    private String userFirstName;
    private String userLastName;
    private BookingType bookingType;
    private BookingStatus status;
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
    private LocalDateTime eventTimestamp;
    private String eventType;
}


