package com.booking.notification_service.service;

import com.booking.notification_service.dto.BookingEvent;
import com.booking.notification_service.service.NotificationService;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.kafka.support.KafkaHeaders;
import org.springframework.messaging.handler.annotation.Header;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
@Slf4j
public class BookingEventConsumer {

    private final NotificationService notificationService;
    private final ObjectMapper objectMapper;

    @KafkaListener(topics = "booking-events", groupId = "notification-service-group")
    public void handleBookingEvent(@Payload String message, 
                                 @Header(KafkaHeaders.RECEIVED_TOPIC) String topic,
                                 @Header(KafkaHeaders.RECEIVED_PARTITION) int partition,
                                 @Header(KafkaHeaders.OFFSET) long offset) {
        
        log.info("Received booking event from topic: {}, partition: {}, offset: {}", topic, partition, offset);
        log.info("Raw booking event message: {}", message);
        
        try {
            BookingEvent bookingEvent = objectMapper.readValue(message, BookingEvent.class);
            log.info("Parsed booking event details: {}", bookingEvent);
            
            switch (bookingEvent.getEventType()) {
                case "BOOKING_CREATED":
                    handleBookingCreated(bookingEvent);
                    break;
                case "BOOKING_CONFIRMED":
                    handleBookingConfirmed(bookingEvent);
                    break;
                case "BOOKING_CANCELLED":
                    handleBookingCancelled(bookingEvent);
                    break;
                default:
                    log.warn("Unknown booking event type: {}", bookingEvent.getEventType());
            }
        } catch (Exception e) {
            log.error("Error processing booking event: {}", message, e);
        }
    }

    private void handleBookingCreated(BookingEvent bookingEvent) {
        log.info("Processing booking created event for booking ID: {}", bookingEvent.getBookingId());
        
        String subject = "Booking Confirmation - " + getBookingTypeDisplay(bookingEvent.getBookingType());
        String content = buildBookingCreatedEmailContent(bookingEvent);
        
        notificationService.sendNotification(
            bookingEvent.getUserId(),
            bookingEvent.getUserEmail(),
            bookingEvent.getUserFirstName(),
            bookingEvent.getUserLastName(),
            "BOOKING_CREATED",
            subject,
            content,
            bookingEvent.getBookingId().toString(),
            bookingEvent.getBookingType().toString(),
            bookingEvent.toString()
        );
    }

    private void handleBookingConfirmed(BookingEvent bookingEvent) {
        log.info("Processing booking confirmed event for booking ID: {}", bookingEvent.getBookingId());
        
        String subject = "Booking Confirmed - " + getBookingTypeDisplay(bookingEvent.getBookingType());
        String content = buildBookingConfirmedEmailContent(bookingEvent);
        
        notificationService.sendNotification(
            bookingEvent.getUserId(),
            bookingEvent.getUserEmail(),
            bookingEvent.getUserFirstName(),
            bookingEvent.getUserLastName(),
            "BOOKING_CONFIRMED",
            subject,
            content,
            bookingEvent.getBookingId().toString(),
            bookingEvent.getBookingType().toString(),
            bookingEvent.toString()
        );
    }

    private void handleBookingCancelled(BookingEvent bookingEvent) {
        log.info("Processing booking cancelled event for booking ID: {}", bookingEvent.getBookingId());
        
        String subject = "Booking Cancelled - " + getBookingTypeDisplay(bookingEvent.getBookingType());
        String content = buildBookingCancelledEmailContent(bookingEvent);
        
        notificationService.sendNotification(
            bookingEvent.getUserId(),
            bookingEvent.getUserEmail(),
            bookingEvent.getUserFirstName(),
            bookingEvent.getUserLastName(),
            "BOOKING_CANCELLED",
            subject,
            content,
            bookingEvent.getBookingId().toString(),
            bookingEvent.getBookingType().toString(),
            bookingEvent.toString()
        );
    }

    private String getBookingTypeDisplay(String bookingType) {
        switch (bookingType) {
            case "HOTEL": return "Hotel Reservation";
            case "FLIGHT": return "Flight Booking";
            case "TAXI": return "Taxi Booking";
            default: return "Booking";
        }
    }

    private String buildBookingCreatedEmailContent(BookingEvent bookingEvent) {
        StringBuilder content = new StringBuilder();
        content.append("Dear ").append(bookingEvent.getUserFirstName()).append(" ").append(bookingEvent.getUserLastName()).append(",\n\n");
        content.append("Thank you for your booking! Your reservation has been created successfully.\n\n");
        
        content.append("Booking Details:\n");
        content.append("- Booking ID: ").append(bookingEvent.getBookingId()).append("\n");
        content.append("- Type: ").append(getBookingTypeDisplay(bookingEvent.getBookingType())).append("\n");
        
        if ("HOTEL".equals(bookingEvent.getBookingType())) {
            content.append("- Hotel: ").append(bookingEvent.getHotelName()).append("\n");
            content.append("- Room: ").append(bookingEvent.getRoomType()).append(" (").append(bookingEvent.getRoomNumber()).append(")\n");
            content.append("- Check-in: ").append(bookingEvent.getCheckInDate()).append("\n");
            content.append("- Check-out: ").append(bookingEvent.getCheckOutDate()).append("\n");
        } else if ("FLIGHT".equals(bookingEvent.getBookingType())) {
            content.append("- Flight: ").append(bookingEvent.getFlightNumber()).append(" (").append(bookingEvent.getAirline()).append(")\n");
            content.append("- Route: ").append(bookingEvent.getOriginCity()).append(" → ").append(bookingEvent.getDestinationCity()).append("\n");
            content.append("- Departure: ").append(bookingEvent.getDepartureDate()).append("\n");
            content.append("- Arrival: ").append(bookingEvent.getArrivalDate()).append("\n");
        } else if ("TAXI".equals(bookingEvent.getBookingType())) {
            content.append("- Pickup: ").append(bookingEvent.getTaxiPickupAddress()).append("\n");
            content.append("- Destination: ").append(bookingEvent.getTaxiDestinationAddress()).append("\n");
        }
        
        content.append("- Price: ").append(bookingEvent.getPrice()).append(" ").append(bookingEvent.getCurrency()).append("\n");
        content.append("- Status: ").append(bookingEvent.getStatus()).append("\n\n");
        
        content.append("Please keep this confirmation for your records.\n\n");
        content.append("Best regards,\n");
        content.append("Booking Platform Team");
        
        return content.toString();
    }

    private String buildBookingConfirmedEmailContent(BookingEvent bookingEvent) {
        StringBuilder content = new StringBuilder();
        content.append("Dear ").append(bookingEvent.getUserFirstName()).append(" ").append(bookingEvent.getUserLastName()).append(",\n\n");
        content.append("Great news! Your booking has been confirmed.\n\n");
        
        content.append("Confirmed Booking Details:\n");
        content.append("- Booking ID: ").append(bookingEvent.getBookingId()).append("\n");
        content.append("- Type: ").append(getBookingTypeDisplay(bookingEvent.getBookingType())).append("\n");
        
        if ("HOTEL".equals(bookingEvent.getBookingType())) {
            content.append("- Hotel: ").append(bookingEvent.getHotelName()).append("\n");
            content.append("- Room: ").append(bookingEvent.getRoomType()).append(" (").append(bookingEvent.getRoomNumber()).append(")\n");
            content.append("- Check-in: ").append(bookingEvent.getCheckInDate()).append("\n");
            content.append("- Check-out: ").append(bookingEvent.getCheckOutDate()).append("\n");
        } else if ("FLIGHT".equals(bookingEvent.getBookingType())) {
            content.append("- Flight: ").append(bookingEvent.getFlightNumber()).append(" (").append(bookingEvent.getAirline()).append(")\n");
            content.append("- Route: ").append(bookingEvent.getOriginCity()).append(" → ").append(bookingEvent.getDestinationCity()).append("\n");
            content.append("- Departure: ").append(bookingEvent.getDepartureDate()).append("\n");
            content.append("- Arrival: ").append(bookingEvent.getArrivalDate()).append("\n");
        }
        
        content.append("- Price: ").append(bookingEvent.getPrice()).append(" ").append(bookingEvent.getCurrency()).append("\n");
        content.append("- Status: ").append(bookingEvent.getStatus()).append("\n\n");
        
        content.append("Your booking is now confirmed and ready!\n\n");
        content.append("Best regards,\n");
        content.append("Booking Platform Team");
        
        return content.toString();
    }

    private String buildBookingCancelledEmailContent(BookingEvent bookingEvent) {
        StringBuilder content = new StringBuilder();
        content.append("Dear ").append(bookingEvent.getUserFirstName()).append(" ").append(bookingEvent.getUserLastName()).append(",\n\n");
        content.append("Your booking has been cancelled as requested.\n\n");
        
        content.append("Cancelled Booking Details:\n");
        content.append("- Booking ID: ").append(bookingEvent.getBookingId()).append("\n");
        content.append("- Type: ").append(getBookingTypeDisplay(bookingEvent.getBookingType())).append("\n");
        
        if ("HOTEL".equals(bookingEvent.getBookingType())) {
            content.append("- Hotel: ").append(bookingEvent.getHotelName()).append("\n");
            content.append("- Room: ").append(bookingEvent.getRoomType()).append(" (").append(bookingEvent.getRoomNumber()).append(")\n");
            content.append("- Check-in: ").append(bookingEvent.getCheckInDate()).append("\n");
            content.append("- Check-out: ").append(bookingEvent.getCheckOutDate()).append("\n");
        } else if ("FLIGHT".equals(bookingEvent.getBookingType())) {
            content.append("- Flight: ").append(bookingEvent.getFlightNumber()).append(" (").append(bookingEvent.getAirline()).append("\n");
            content.append("- Route: ").append(bookingEvent.getOriginCity()).append(" → ").append(bookingEvent.getDestinationCity()).append("\n");
            content.append("- Departure: ").append(bookingEvent.getDepartureDate()).append("\n");
            content.append("- Arrival: ").append(bookingEvent.getArrivalDate()).append("\n");
        }
        
        content.append("- Price: ").append(bookingEvent.getPrice()).append(" ").append(bookingEvent.getCurrency()).append("\n");
        content.append("- Status: ").append(bookingEvent.getStatus()).append("\n\n");
        
        content.append("If you have any questions about this cancellation, please contact our support team.\n\n");
        content.append("Best regards,\n");
        content.append("Booking Platform Team");
        
        return content.toString();
    }
}


