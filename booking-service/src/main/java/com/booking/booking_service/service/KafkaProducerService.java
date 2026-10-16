package com.booking.booking_service.service;

import com.booking.booking_service.dto.BookingEvent;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.kafka.support.SendResult;
import org.springframework.stereotype.Service;

import java.util.concurrent.CompletableFuture;

@Service
@RequiredArgsConstructor
@Slf4j
public class KafkaProducerService {

    private final KafkaTemplate<String, Object> kafkaTemplate;

    public void sendBookingEvent(BookingEvent bookingEvent) {
        String topic = "booking-events";
        
        log.info("Sending booking event to topic {}: {}", topic, bookingEvent);
        
        CompletableFuture<SendResult<String, Object>> future = kafkaTemplate.send(topic, bookingEvent.getBookingId().toString(), bookingEvent);
        
        future.whenComplete((result, ex) -> {
            if (ex == null) {
                log.info("Successfully sent booking event with offset: {}", result.getRecordMetadata().offset());
            } else {
                log.error("Failed to send booking event: {}", ex.getMessage());
            }
        });
    }

    public void sendBookingCreatedEvent(BookingEvent bookingEvent) {
        bookingEvent.setEventType("BOOKING_CREATED");
        sendBookingEvent(bookingEvent);
    }

    public void sendBookingConfirmedEvent(BookingEvent bookingEvent) {
        bookingEvent.setEventType("BOOKING_CONFIRMED");
        sendBookingEvent(bookingEvent);
    }

    public void sendBookingCancelledEvent(BookingEvent bookingEvent) {
        bookingEvent.setEventType("BOOKING_CANCELLED");
        sendBookingEvent(bookingEvent);
    }

    public void sendBookingUpdatedEvent(BookingEvent bookingEvent) {
        bookingEvent.setEventType("BOOKING_UPDATED");
        sendBookingEvent(bookingEvent);
    }
}


