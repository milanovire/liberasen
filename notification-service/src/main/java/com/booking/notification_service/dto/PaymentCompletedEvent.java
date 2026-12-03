package com.booking.notification_service.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class PaymentCompletedEvent {
    private String orderId;
    private String userId;
    private String userEmail;
    private String firstName;
    private String lastName;
    private String bookingType;
    private BigDecimal totalAmount;
    private LocalDateTime paymentDate;

    private String hotelName;
    private String roomNumber;
    private String roomType;
    private LocalDateTime checkInDate;
    private LocalDateTime checkOutDate;

    private String flightNumber;
    private String aircraftName;
    private LocalDateTime departureTime;
    private String departureAirport;
    private String arrivalAirport;

    private String taxiNumber;
    private LocalDateTime pickupTime;
    private String pickupLocation;
    private String destinationLocation;
}



















