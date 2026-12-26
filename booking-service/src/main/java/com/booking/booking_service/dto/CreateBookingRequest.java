package com.booking.booking_service.dto;

import com.booking.booking_service.entity.BookingType;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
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
    
    @NotNull(message = "Booking type is required")
    private BookingType bookingType;

    private String hotelName;
    private Long hotelId;
    private String roomType;
    private String roomNumber;
    private Long roomId;
    private String travelerFirstName;
    private String travelerLastName;
    private String travelerEmail;
    private String travelerPhone;
    private LocalDateTime checkInDate;
    private LocalDateTime checkOutDate;

    private String flightNumber;
    private String airline;
    private String originCity;
    private String destinationCity;
    private LocalDateTime departureDate;
    private LocalDateTime arrivalDate;

    private String taxiPickupAddress;
    private String taxiDestinationAddress;
    
    @NotNull(message = "Price is required")
    @Positive(message = "Price must be positive")
    private BigDecimal price;
    
    @Builder.Default
    private String currency = "USD";
    
    @Positive(message = "Passenger count must be positive")
    @Builder.Default
    private Integer passengerCount = 1;
    
    private String specialRequests;
    
    private Long clientId;
}


