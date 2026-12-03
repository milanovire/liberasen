package com.booking.notification_service.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class EmailTemplateData {
    private String firstName;
    private String lastName;
    private String companyName;
    private String bookingType;
    private LocalDateTime bookingDate;
    private BigDecimal totalAmount;
    private String currency;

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

    public String getFullName() {
        return firstName + " " + lastName;
    }
    
    public String getFormattedAmount() {
        return String.format("%.2f %s", totalAmount, currency != null ? currency : "USD");
    }
    
    public String getFormattedBookingDate() {
        return bookingDate != null ? bookingDate.toString() : "";
    }
    
    public String getFormattedCheckInDate() {
        return checkInDate != null ? checkInDate.toString() : "";
    }
    
    public String getFormattedCheckOutDate() {
        return checkOutDate != null ? checkOutDate.toString() : "";
    }
    
    public String getFormattedDepartureTime() {
        return departureTime != null ? departureTime.toString() : "";
    }
    
    public String getFormattedPickupTime() {
        return pickupTime != null ? pickupTime.toString() : "";
    }
}



















