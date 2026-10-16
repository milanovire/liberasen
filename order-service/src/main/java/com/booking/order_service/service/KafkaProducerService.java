package com.booking.order_service.service;

import com.booking.order_service.dto.PaymentEvent;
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

    private final KafkaTemplate<String, PaymentEvent> kafkaTemplate;

    public void sendPaymentEvent(PaymentEvent paymentEvent) {
        String topic = "payment-events";
        
        log.info("Sending payment event to topic {}: {}", topic, paymentEvent);
        
        CompletableFuture<SendResult<String, PaymentEvent>> future = kafkaTemplate.send(topic, paymentEvent.getOrderId().toString(), paymentEvent);
        
        future.whenComplete((result, ex) -> {
            if (ex == null) {
                log.info("Successfully sent payment event with offset: {}", result.getRecordMetadata().offset());
            } else {
                log.error("Failed to send payment event: {}", ex.getMessage());
            }
        });
    }

    public void sendPaymentCreatedEvent(PaymentEvent paymentEvent) {
        paymentEvent.setEventType("PAYMENT_CREATED");
        sendPaymentEvent(paymentEvent);
    }

    public void sendPaymentCompletedEvent(PaymentEvent paymentEvent) {
        paymentEvent.setEventType("PAYMENT_COMPLETED");
        sendPaymentEvent(paymentEvent);
    }

    public void sendPaymentFailedEvent(PaymentEvent paymentEvent) {
        paymentEvent.setEventType("PAYMENT_FAILED");
        sendPaymentEvent(paymentEvent);
    }
}


