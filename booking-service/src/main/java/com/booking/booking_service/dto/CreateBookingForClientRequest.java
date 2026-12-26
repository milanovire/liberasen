package com.booking.booking_service.dto;

import com.fasterxml.jackson.annotation.JsonFormat;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Future;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CreateBookingForClientRequest {
    
    @NotNull(message = "Hotel ID is required")
    private Long hotelId;
    
    @NotNull(message = "Room ID is required")
    private Long roomId;
    
    @NotNull(message = "Check-in date is required")
    @Future(message = "Check-in date must be in the future")
    @JsonFormat(pattern = "yyyy-MM-dd")
    private LocalDate checkInDate;
    
    @NotNull(message = "Check-out date is required")
    @Future(message = "Check-out date must be in the future")
    @JsonFormat(pattern = "yyyy-MM-dd")
    private LocalDate checkOutDate;
    
    @Min(value = 1, message = "Number of guests must be at least 1")
    private Integer numberOfGuests;
    
    private String specialRequests;

    @NotBlank(message = "Traveller first name is required")
    @Size(max = 100)
    private String travelerFirstName;

    @NotBlank(message = "Traveller last name is required")
    @Size(max = 100)
    private String travelerLastName;

    @NotBlank(message = "Traveller email is required")
    @Email(message = "Traveller email must be valid")
    @Size(max = 255)
    private String travelerEmail;

    @Size(max = 50)
    private String travelerPhone;
    
    @NotNull(message = "Client user ID is required")
    private Long clientUserId;
    
    private Long bookedByAgentId;
}



