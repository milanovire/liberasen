package com.booking.notification_service.service;

import com.booking.notification_service.dto.BookingNotificationRequest;
import com.booking.notification_service.dto.PaymentCompletedEvent;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
@Slf4j
public class PaymentCompletedConsumer {

    private final EmailService emailService;
    private final ObjectMapper objectMapper;

    @KafkaListener(topics = "payment-completed", groupId = "notification-service-group")
    public void handlePaymentCompleted(String message) {
        try {
            log.info("Received payment completed event: {}", message);
            
            PaymentCompletedEvent event = objectMapper.readValue(message, PaymentCompletedEvent.class);

            BookingNotificationRequest request = convertToBookingNotificationRequest(event);

            boolean success = emailService.sendBookingConfirmationEmail(request);
            
            if (success) {
                log.info("Booking confirmation email sent successfully for order: {}", event.getOrderId());
            } else {
                log.error("Failed to send booking confirmation email for order: {}", event.getOrderId());
            }
            
        } catch (Exception e) {
            log.error("Error processing payment completed event: {}", message, e);
        }
    }
    
    private BookingNotificationRequest convertToBookingNotificationRequest(PaymentCompletedEvent event) {
        BookingNotificationRequest request = new BookingNotificationRequest();
        request.setUserEmail(event.getUserEmail());
        request.setFirstName(event.getFirstName());
        request.setLastName(event.getLastName());
        request.setBookingType(event.getBookingType());
        request.setBookingDate(event.getPaymentDate());
        request.setTotalAmount(event.getTotalAmount());

        if ("HOTEL".equals(event.getBookingType())) {
            request.setHotelName(event.getHotelName());
            request.setRoomNumber(event.getRoomNumber());
            request.setRoomType(event.getRoomType());
            request.setCheckInDate(event.getCheckInDate());
            request.setCheckOutDate(event.getCheckOutDate());
        } else if ("FLIGHT".equals(event.getBookingType())) {
            request.setFlightNumber(event.getFlightNumber());
            request.setAircraftName(event.getAircraftName());
            request.setDepartureTime(event.getDepartureTime());
            request.setDepartureAirport(event.getDepartureAirport());
            request.setArrivalAirport(event.getArrivalAirport());
        } else if ("TAXI".equals(event.getBookingType())) {
            request.setTaxiNumber(event.getTaxiNumber());
            request.setPickupTime(event.getPickupTime());
            request.setPickupLocation(event.getPickupLocation());
            request.setDestinationLocation(event.getDestinationLocation());
        }
        
        return request;
    }
}



















