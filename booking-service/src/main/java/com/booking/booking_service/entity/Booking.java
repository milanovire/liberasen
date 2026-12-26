package com.booking.booking_service.entity;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "bookings")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Booking {
    
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    
    @NotNull(message = "User ID is required")
    @Column(name = "user_id", nullable = false)
    private Long userId;
    
    @NotNull(message = "Booking type is required")
    @Enumerated(EnumType.STRING)
    @Column(name = "booking_type", nullable = false)
    private BookingType bookingType;
    
    @NotNull(message = "Booking status is required")
    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false)
    private BookingStatus status;
    
    @Column(name = "booking_date", nullable = false)
    private LocalDateTime bookingDate;

    @Column(name = "hold_expires_at")
    private LocalDateTime holdExpiresAt;
    
    @Column(name = "check_in_date")
    private LocalDateTime checkInDate;
    
    @Column(name = "check_out_date")
    private LocalDateTime checkOutDate;
    
    @Column(name = "departure_date")
    private LocalDateTime departureDate;
    
    @Column(name = "arrival_date")
    private LocalDateTime arrivalDate;
    
    @Column(name = "origin_city")
    private String originCity;
    
    @Column(name = "destination_city")
    private String destinationCity;
    
    @Column(name = "hotel_id")
    private Long hotelId;

    @Column(name = "hotel_name")
    private String hotelName;
    
    @Column(name = "room_type")
    private String roomType;
    
    @Column(name = "room_number")
    private String roomNumber;

    @Column(name = "room_id")
    private Long roomId;

    @Column(name = "traveler_first_name", length = 100)
    private String travelerFirstName;

    @Column(name = "traveler_last_name", length = 100)
    private String travelerLastName;

    @Column(name = "traveler_email", length = 255)
    private String travelerEmail;

    @Column(name = "traveler_phone", length = 50)
    private String travelerPhone;
    
    @Column(name = "flight_number")
    private String flightNumber;
    
    @Column(name = "airline")
    private String airline;
    
    @Column(name = "taxi_pickup_address")
    private String taxiPickupAddress;
    
    @Column(name = "taxi_destination_address")
    private String taxiDestinationAddress;
    
    @Column(name = "price", precision = 10, scale = 2)
    private BigDecimal price;
    
    @Column(name = "currency", length = 3)
    @Builder.Default
    private String currency = "USD";
    
    @Column(name = "passenger_count")
    @Builder.Default
    private Integer passengerCount = 1;
    
    @Column(name = "special_requests", columnDefinition = "TEXT")
    private String specialRequests;
    
    @Column(name = "travel_agent_id")
    private Long travelAgentId;
    
    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;
    
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;
    
    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        updatedAt = LocalDateTime.now();
        if (bookingDate == null) {
            bookingDate = LocalDateTime.now();
        }
    }
    
    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
}


