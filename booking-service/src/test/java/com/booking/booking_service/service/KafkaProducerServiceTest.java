package com.booking.booking_service.service;

import com.booking.booking_service.dto.BookingEvent;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.apache.kafka.clients.producer.RecordMetadata;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.kafka.support.SendResult;

import java.util.concurrent.CompletableFuture;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class KafkaProducerServiceTest {

    @Mock
    private KafkaTemplate<String, String> kafkaTemplate;
    @Mock
    private SendResult<String, String> sendResult;
    @Mock
    private RecordMetadata recordMetadata;

    private KafkaProducerService kafkaProducerService;

    @BeforeEach
    void setUp() throws Exception {
        kafkaProducerService = new KafkaProducerService(kafkaTemplate, new ObjectMapper());
        lenient().when(sendResult.getRecordMetadata()).thenReturn(recordMetadata);
        lenient().when(recordMetadata.offset()).thenReturn(42L);
    }

    private BookingEvent event() {
        return BookingEvent.builder()
                .bookingId(1L)
                .userId(10L)
                .build();
    }

    @SuppressWarnings("unchecked")
    private void mockSend() throws Exception {
        when(kafkaTemplate.send(anyString(), anyString(), anyString()))
                .thenReturn(CompletableFuture.completedFuture(sendResult));
    }

    @Test
    void sendBookingCreatedEventSetsTypeAndSends() throws Exception {
        mockSend();
        BookingEvent event = event();
        kafkaProducerService.sendBookingCreatedEvent(event);

        assertThat(event.getEventType()).isEqualTo("BOOKING_CREATED");
        verify(kafkaTemplate).send(eq("booking-events"), eq("1"), anyString());
    }

    @Test
    void sendBookingConfirmedEventSetsType() throws Exception {
        mockSend();
        BookingEvent event = event();
        kafkaProducerService.sendBookingConfirmedEvent(event);
        assertThat(event.getEventType()).isEqualTo("BOOKING_CONFIRMED");
    }

    @Test
    void sendBookingCancelledEventSetsType() throws Exception {
        mockSend();
        BookingEvent event = event();
        kafkaProducerService.sendBookingCancelledEvent(event);
        assertThat(event.getEventType()).isEqualTo("BOOKING_CANCELLED");
    }

    @Test
    void sendBookingUpdatedEventSetsType() throws Exception {
        mockSend();
        BookingEvent event = event();
        kafkaProducerService.sendBookingUpdatedEvent(event);
        assertThat(event.getEventType()).isEqualTo("BOOKING_UPDATED");
    }

    @Test
    @SuppressWarnings("unchecked")
    void sendBookingEventHandlesFailedFuture() throws Exception {
        CompletableFuture<SendResult<String, String>> failed = new CompletableFuture<>();
        failed.completeExceptionally(new RuntimeException("broker down"));
        when(kafkaTemplate.send(anyString(), anyString(), anyString())).thenReturn(failed);

        kafkaProducerService.sendBookingEvent(event());
    }
}
