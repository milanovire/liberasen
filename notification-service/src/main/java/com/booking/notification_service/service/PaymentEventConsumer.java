package com.booking.notification_service.service;

import com.booking.notification_service.dto.PaymentEvent;
import com.booking.notification_service.dto.BookingNotificationRequest;
import com.booking.notification_service.service.NotificationService;
import com.booking.notification_service.service.EmailService;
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
public class PaymentEventConsumer {

    private final NotificationService notificationService;
    private final EmailService emailService;
    private final ObjectMapper objectMapper;

    @KafkaListener(topics = "payment-events", groupId = "notification-service-group")
    public void handlePaymentEvent(@Payload String message, 
                                 @Header(KafkaHeaders.RECEIVED_TOPIC) String topic,
                                 @Header(KafkaHeaders.RECEIVED_PARTITION) int partition,
                                 @Header(KafkaHeaders.OFFSET) long offset) {
        
        log.info("Received payment event from topic: {}, partition: {}, offset: {}", topic, partition, offset);
        log.info("Raw payment event message: {}", message);
        
        try {
            PaymentEvent paymentEvent = objectMapper.readValue(message, PaymentEvent.class);
            log.info("Parsed payment event details: {}", paymentEvent);
            
            switch (paymentEvent.getEventType()) {
                case "PAYMENT_CREATED":
                    handlePaymentCreated(paymentEvent);
                    break;
                case "PAYMENT_COMPLETED":
                    handlePaymentCompleted(paymentEvent);
                    break;
                case "PAYMENT_FAILED":
                    handlePaymentFailed(paymentEvent);
                    break;
                default:
                    log.warn("Unknown payment event type: {}", paymentEvent.getEventType());
            }
        } catch (Exception e) {
            log.error("Error processing payment event: {}", message, e);
        }
    }

    private void handlePaymentCreated(PaymentEvent paymentEvent) {
        log.info("Processing payment created event for order ID: {}", paymentEvent.getOrderId());
        
        String subject = "Payment Initiated - Order #" + paymentEvent.getOrderId();
        String content = buildPaymentCreatedEmailContent(paymentEvent);
        
        notificationService.sendNotification(
            paymentEvent.getUserId(),
            paymentEvent.getUserEmail(),
            paymentEvent.getUserFirstName(),
            paymentEvent.getUserLastName(),
            "PAYMENT_CREATED",
            subject,
            content,
            paymentEvent.getOrderId().toString(),
            "PAYMENT",
            paymentEvent.toString()
        );
    }

    private void handlePaymentCompleted(PaymentEvent paymentEvent) {
        log.info("Processing payment completed event for order ID: {}", paymentEvent.getOrderId());
        
        try {
            if (paymentEvent.getUserEmail() == null || paymentEvent.getUserEmail().trim().isEmpty()) {
                log.warn("User email is null or empty for order ID: {}, skipping email notification", paymentEvent.getOrderId());

                String subject = "Payment Successful - Order #" + paymentEvent.getOrderId();
                String content = buildPaymentCompletedEmailContent(paymentEvent);
                
                notificationService.saveNotificationOnly(
                    paymentEvent.getUserId(),
                    "no-email@booking.com",
                    paymentEvent.getUserFirstName() != null ? paymentEvent.getUserFirstName() : "User",
                    paymentEvent.getUserLastName() != null ? paymentEvent.getUserLastName() : "Unknown",
                    "PAYMENT_COMPLETED",
                    subject,
                    content,
                    paymentEvent.getOrderId().toString(),
                    "PAYMENT",
                    paymentEvent.toString()
                );
                return;
            }

            BookingNotificationRequest bookingRequest = createBookingNotificationRequest(paymentEvent);

            boolean emailSent = emailService.sendBookingConfirmationEmail(bookingRequest);
            
            if (emailSent) {
                log.info("Booking confirmation email sent successfully for order ID: {}", paymentEvent.getOrderId());
            } else {
                log.error("Failed to send booking confirmation email for order ID: {}", paymentEvent.getOrderId());
            }

            String subject = "Payment Successful - Order #" + paymentEvent.getOrderId();
            String content = buildPaymentCompletedEmailContent(paymentEvent);

            try {
                notificationService.saveNotificationOnly(
                    paymentEvent.getUserId(),
                    paymentEvent.getUserEmail(),
                    paymentEvent.getUserFirstName(),
                    paymentEvent.getUserLastName(),
                    "PAYMENT_COMPLETED",
                    subject,
                    content,
                    paymentEvent.getOrderId().toString(),
                    "PAYMENT",
                    paymentEvent.toString()
                );
                log.info("Notification saved to database for order ID: {}", paymentEvent.getOrderId());
            } catch (Exception dbError) {
                log.error("Failed to save notification to database for order ID: {}", paymentEvent.getOrderId(), dbError);
            }
            
        } catch (Exception e) {
            log.error("Error processing payment completed event for order ID: {}", paymentEvent.getOrderId(), e);
        }
    }

    private void handlePaymentFailed(PaymentEvent paymentEvent) {
        log.info("Processing payment failed event for order ID: {}", paymentEvent.getOrderId());
        
        String subject = "Payment Failed - Order #" + paymentEvent.getOrderId();
        String content = buildPaymentFailedEmailContent(paymentEvent);
        
        notificationService.sendNotification(
            paymentEvent.getUserId(),
            paymentEvent.getUserEmail(),
            paymentEvent.getUserFirstName(),
            paymentEvent.getUserLastName(),
            "PAYMENT_FAILED",
            subject,
            content,
            paymentEvent.getOrderId().toString(),
            "PAYMENT",
            paymentEvent.toString()
        );
    }

    private String buildPaymentCreatedEmailContent(PaymentEvent paymentEvent) {
        StringBuilder content = new StringBuilder();
        content.append("Dear ").append(paymentEvent.getUserFirstName()).append(" ").append(paymentEvent.getUserLastName()).append(",\n\n");
        content.append("Your payment has been initiated for your booking.\n\n");
        
        content.append("Payment Details:\n");
        content.append("- Order ID: ").append(paymentEvent.getOrderId()).append("\n");
        content.append("- Booking ID: ").append(paymentEvent.getBookingId()).append("\n");
        content.append("- Amount: ").append(paymentEvent.getAmount()).append(" ").append(paymentEvent.getCurrency()).append("\n");
        content.append("- Payment Method: ").append(paymentEvent.getPaymentMethod()).append("\n");
        content.append("- Transaction ID: ").append(paymentEvent.getTransactionId()).append("\n");
        content.append("- Status: ").append(paymentEvent.getPaymentStatusString()).append("\n\n");
        
        content.append("Your payment is being processed. You will receive another notification once the payment is completed.\n\n");
        content.append("Best regards,\n");
        content.append("Booking Platform Team");
        
        return content.toString();
    }


    private String buildPaymentCompletedEmailContent(PaymentEvent paymentEvent) {
        StringBuilder content = new StringBuilder();
        content.append("Dear ").append(paymentEvent.getUserFirstName()).append(" ").append(paymentEvent.getUserLastName()).append(",\n\n");
        content.append("Great news! Your payment has been processed successfully.\n\n");
        
        content.append("Payment Details:\n");
        content.append("- Order ID: ").append(paymentEvent.getOrderId()).append("\n");
        content.append("- Booking ID: ").append(paymentEvent.getBookingId()).append("\n");
        content.append("- Amount: ").append(paymentEvent.getAmount()).append(" ").append(paymentEvent.getCurrency()).append("\n");
        content.append("- Payment Method: ").append(paymentEvent.getPaymentMethod()).append("\n");
        content.append("- Transaction ID: ").append(paymentEvent.getTransactionId()).append("\n");
        content.append("- Payment Reference: ").append(paymentEvent.getPaymentReference()).append("\n");
        content.append("- Payment Date: ").append(paymentEvent.getPaymentDate()).append("\n");
        content.append("- Status: ").append(paymentEvent.getPaymentStatusString()).append("\n\n");
        
        content.append("Your booking is now fully paid and confirmed. Please keep this receipt for your records.\n\n");
        content.append("Best regards,\n");
        content.append("Booking Platform Team");
        
        return content.toString();
    }

    private String buildPaymentFailedEmailContent(PaymentEvent paymentEvent) {
        StringBuilder content = new StringBuilder();
        content.append("Dear ").append(paymentEvent.getUserFirstName()).append(" ").append(paymentEvent.getUserLastName()).append(",\n\n");
        content.append("Unfortunately, your payment could not be processed.\n\n");
        
        content.append("Payment Details:\n");
        content.append("- Order ID: ").append(paymentEvent.getOrderId()).append("\n");
        content.append("- Booking ID: ").append(paymentEvent.getBookingId()).append("\n");
        content.append("- Amount: ").append(paymentEvent.getAmount()).append(" ").append(paymentEvent.getCurrency()).append("\n");
        content.append("- Payment Method: ").append(paymentEvent.getPaymentMethod()).append("\n");
        content.append("- Transaction ID: ").append(paymentEvent.getTransactionId()).append("\n");
        content.append("- Status: ").append(paymentEvent.getPaymentStatus()).append("\n");
        
        if (paymentEvent.getFailureReason() != null) {
            content.append("- Failure Reason: ").append(paymentEvent.getFailureReason()).append("\n");
        }
        
        content.append("\n");
        content.append("Please try again with a different payment method or contact our support team for assistance.\n\n");
        content.append("Best regards,\n");
        content.append("Booking Platform Team");
        
        return content.toString();
    }
    
    private BookingNotificationRequest createBookingNotificationRequest(PaymentEvent paymentEvent) {
        log.info("Creating BookingNotificationRequest from PaymentEvent: userId={}, email={}, firstName={}, lastName={}", 
                paymentEvent.getUserId(), paymentEvent.getUserEmail(), paymentEvent.getUserFirstName(), paymentEvent.getUserLastName());
        
        BookingNotificationRequest request = BookingNotificationRequest.builder()
                .userId(paymentEvent.getUserId())
                .userEmail(paymentEvent.getUserEmail() != null ? paymentEvent.getUserEmail() : "user@booking.com")
                .firstName(paymentEvent.getUserFirstName() != null ? paymentEvent.getUserFirstName() : "User")
                .lastName(paymentEvent.getUserLastName() != null ? paymentEvent.getUserLastName() : "Unknown")
                .orderId(paymentEvent.getOrderId())
                .bookingId(paymentEvent.getBookingId())
                .bookingType("HOTEL")
                .amount(paymentEvent.getAmount())
                .totalAmount(paymentEvent.getAmount())
                .currency(paymentEvent.getCurrency() != null ? paymentEvent.getCurrency() : "USD")
                .paymentMethod(paymentEvent.getPaymentMethod() != null ? paymentEvent.getPaymentMethod() : "Credit Card")
                .transactionId(paymentEvent.getTransactionId() != null ? paymentEvent.getTransactionId() : "TXN-" + System.currentTimeMillis())
                .paymentStatus(paymentEvent.getPaymentStatus() != null ? paymentEvent.getPaymentStatus().toString() : "COMPLETED")
                .paymentDate(paymentEvent.getPaymentDate() != null ? paymentEvent.getPaymentDate() : java.time.LocalDateTime.now())
                .bookingDate(java.time.LocalDateTime.now())
                .hotelName("Hotel Booking")
                .roomNumber("Room #" + (paymentEvent.getBookingId() != null ? paymentEvent.getBookingId() : "Unknown"))
                .roomType("Standard Room")
                .checkInDate(java.time.LocalDateTime.now().plusDays(1))
                .checkOutDate(java.time.LocalDateTime.now().plusDays(3))
                .build();
        
        log.info("BookingNotificationRequest created: firstName={}, lastName={}, userEmail={}, bookingType={}", 
                request.getFirstName(), request.getLastName(), request.getUserEmail(), request.getBookingType());
        
        return request;
    }
}


