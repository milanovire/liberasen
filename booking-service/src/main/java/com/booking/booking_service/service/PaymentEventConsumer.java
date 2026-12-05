package com.booking.booking_service.service;

import com.booking.booking_service.entity.Booking;
import com.booking.booking_service.entity.BookingStatus;
import com.booking.booking_service.repository.BookingRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
@RequiredArgsConstructor
@Slf4j
public class PaymentEventConsumer {

    private final BookingRepository bookingRepository;
    private final BookingService bookingService;
    private final KafkaProducerService kafkaProducerService;
    private final ObjectMapper objectMapper;

    @KafkaListener(topics = "payment-events", groupId = "booking-service-group")
    @Transactional
    public void handlePaymentEvent(String message) {
        try {
            JsonNode event = objectMapper.readTree(message);
            String eventType = event.path("eventType").asText(null);
            Long bookingId = event.path("bookingId").isNumber() ? event.path("bookingId").asLong() : null;

            if (bookingId == null || eventType == null) {
                log.warn("Ignoring payment event without bookingId or eventType: {}", message);
                return;
            }

            Booking booking = bookingRepository.findById(bookingId).orElse(null);
            if (booking == null) {
                log.warn("Booking {} not found for payment event {}", bookingId, eventType);
                return;
            }

            if ("PAYMENT_COMPLETED".equals(eventType)) {
                if (booking.getStatus() == BookingStatus.RESERVED) {
                    booking.setStatus(BookingStatus.PAID);
                    bookingRepository.save(booking);
                    kafkaProducerService.sendBookingUpdatedEvent(
                            bookingService.createBookingEvent(booking, booking.getUserId()));
                    log.info("Booking {} marked as PAID after successful payment", bookingId);
                }
            } else if ("PAYMENT_FAILED".equals(eventType)) {
                if (booking.getStatus() == BookingStatus.RESERVED) {
                    booking.setStatus(BookingStatus.CANCELLED);
                    bookingRepository.save(booking);
                    kafkaProducerService.sendBookingCancelledEvent(
                            bookingService.createBookingEvent(booking, booking.getUserId()));
                    log.info("Booking {} cancelled after failed payment", bookingId);
                }
            }
        } catch (Exception e) {
            log.error("Failed to process payment event: {}", message, e);
        }
    }
}
