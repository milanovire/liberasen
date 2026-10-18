package com.booking.notification_service.dto;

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
public class BookingNotificationRequest {
    private Long userId;
    private String userEmail;
    private String firstName;
    private String lastName;

    private Long orderId;
    private Long bookingId;
    private String bookingType;
    private LocalDateTime bookingDate;
    private BigDecimal totalAmount;
    private BigDecimal amount;
    private String currency;

    private String paymentMethod;
    private String transactionId;
    private String paymentStatus;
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



















