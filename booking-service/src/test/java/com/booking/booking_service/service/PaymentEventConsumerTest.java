package com.booking.booking_service.service;

import com.booking.booking_service.dto.BookingEvent;
import com.booking.booking_service.entity.Booking;
import com.booking.booking_service.entity.BookingStatus;
import com.booking.booking_service.entity.BookingType;
import com.booking.booking_service.repository.BookingRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Spy;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class PaymentEventConsumerTest {

    @Mock
    private BookingRepository bookingRepository;
    @Mock
    private BookingService bookingService;
    @Mock
    private KafkaProducerService kafkaProducerService;
    @Spy
    private ObjectMapper objectMapper = new ObjectMapper();

    @InjectMocks
    private PaymentEventConsumer consumer;

    private Booking booking(Long id, BookingStatus status) {
        return Booking.builder()
                .id(id)
                .userId(10L)
                .bookingType(BookingType.HOTEL)
                .status(status)
                .bookingDate(LocalDateTime.now())
                .price(BigDecimal.TEN)
                .build();
    }

    @Test
    void paymentCompletedMarksReservedBookingPaid() {
        Booking b = booking(1L, BookingStatus.RESERVED);
        when(bookingRepository.findById(1L)).thenReturn(Optional.of(b));
        when(bookingService.createBookingEvent(b, 10L)).thenReturn(BookingEvent.builder().build());
        when(bookingRepository.save(any(Booking.class))).thenAnswer(inv -> inv.getArgument(0));

        consumer.handlePaymentEvent("{\"eventType\":\"PAYMENT_COMPLETED\",\"bookingId\":1}");

        assertThat(b.getStatus()).isEqualTo(BookingStatus.PAID);
        verify(kafkaProducerService).sendBookingUpdatedEvent(any());
    }

    @Test
    void paymentCompletedIgnoresNonReservedBooking() {
        Booking b = booking(1L, BookingStatus.CONFIRMED);
        when(bookingRepository.findById(1L)).thenReturn(Optional.of(b));

        consumer.handlePaymentEvent("{\"eventType\":\"PAYMENT_COMPLETED\",\"bookingId\":1}");

        verify(bookingRepository, never()).save(any());
        verify(kafkaProducerService, never()).sendBookingUpdatedEvent(any());
    }

    @Test
    void paymentFailedCancelsReservedBooking() {
        Booking b = booking(1L, BookingStatus.RESERVED);
        when(bookingRepository.findById(1L)).thenReturn(Optional.of(b));
        when(bookingService.createBookingEvent(b, 10L)).thenReturn(BookingEvent.builder().build());
        when(bookingRepository.save(any(Booking.class))).thenAnswer(inv -> inv.getArgument(0));

        consumer.handlePaymentEvent("{\"eventType\":\"PAYMENT_FAILED\",\"bookingId\":1}");

        assertThat(b.getStatus()).isEqualTo(BookingStatus.CANCELLED);
        verify(kafkaProducerService).sendBookingCancelledEvent(any());
    }

    @Test
    void paymentFailedIgnoresNonReservedBooking() {
        Booking b = booking(1L, BookingStatus.PAID);
        when(bookingRepository.findById(1L)).thenReturn(Optional.of(b));

        consumer.handlePaymentEvent("{\"eventType\":\"PAYMENT_FAILED\",\"bookingId\":1}");

        verify(bookingRepository, never()).save(any());
    }

    @Test
    void ignoresEventWithoutBookingId() {
        consumer.handlePaymentEvent("{\"eventType\":\"PAYMENT_COMPLETED\"}");
        verify(bookingRepository, never()).findById(anyLong());
    }

    @Test
    void ignoresEventWithoutEventType() {
        consumer.handlePaymentEvent("{\"bookingId\":1}");
        verify(bookingRepository, never()).findById(anyLong());
    }

    @Test
    void ignoresUnknownBooking() {
        when(bookingRepository.findById(99L)).thenReturn(Optional.empty());
        consumer.handlePaymentEvent("{\"eventType\":\"PAYMENT_COMPLETED\",\"bookingId\":99}");
        verify(kafkaProducerService, never()).sendBookingUpdatedEvent(any());
    }

    @Test
    void ignoresUnknownEventType() {
        Booking b = booking(1L, BookingStatus.RESERVED);
        when(bookingRepository.findById(1L)).thenReturn(Optional.of(b));

        consumer.handlePaymentEvent("{\"eventType\":\"REFUND\",\"bookingId\":1}");

        verify(bookingRepository, never()).save(any());
    }

    @Test
    void malformedJsonIsSwallowed() {
        assertThatCode(() -> consumer.handlePaymentEvent("not-json{{{"))
                .doesNotThrowAnyException();
    }
}
