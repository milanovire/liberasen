package com.booking.order_service.service;

import com.booking.order_service.entity.PaymentStatus;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.util.Random;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.TimeUnit;

@Service
@RequiredArgsConstructor
@Slf4j
public class PaymentSimulatorService {

    @Value("${payment.simulator.enabled:true}")
    private boolean simulatorEnabled;

    @Value("${payment.simulator.success-rate:1.0}")
    private double successRate;

    @Value("${payment.simulator.processing-time-ms:2000}")
    private long processingTimeMs;

    private final Random random = new Random();

    public CompletableFuture<PaymentResult> processPaymentAsync(String transactionId, String paymentMethod) {
        return CompletableFuture.supplyAsync(() -> {
            try {
                Thread.sleep(processingTimeMs);
                
                if (!simulatorEnabled) {
                    return PaymentResult.success(transactionId, "Payment simulator disabled - auto success");
                }

                boolean isSuccess = random.nextDouble() < successRate;
                
                if (isSuccess) {
                    log.info("Payment simulation successful for transaction: {}", transactionId);
                    return PaymentResult.success(transactionId, "Payment processed successfully");
                } else {
                    String failureReason = generateFailureReason();
                    log.warn("Payment simulation failed for transaction: {} - Reason: {}", transactionId, failureReason);
                    return PaymentResult.failure(transactionId, failureReason);
                }
                
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                log.error("Payment processing interrupted for transaction: {}", transactionId);
                return PaymentResult.failure(transactionId, "Payment processing interrupted");
            } catch (Exception e) {
                log.error("Payment processing error for transaction: {}", transactionId, e);
                return PaymentResult.failure(transactionId, "Payment processing error: " + e.getMessage());
            }
        });
    }

    public PaymentResult processPaymentSync(String transactionId, String paymentMethod) {
        log.info("Processing payment sync for transaction: {}, simulatorEnabled: {}, successRate: {}", 
                transactionId, simulatorEnabled, successRate);
        
        try {
            Thread.sleep(processingTimeMs);
            
            if (!simulatorEnabled) {
                log.info("Simulator disabled - returning success");
                return PaymentResult.success(transactionId, "Payment simulator disabled - auto success");
            }

            boolean isSuccess = random.nextDouble() < successRate;
            log.info("Random check: {} < {} = {}", random.nextDouble(), successRate, isSuccess);
            
            if (isSuccess) {
                log.info("Payment simulation successful for transaction: {}", transactionId);
                PaymentResult result = PaymentResult.success(transactionId, "Payment processed successfully");
                log.info("PaymentResult.isSuccess(): {}", result.isSuccess());
                return result;
            } else {
                String failureReason = generateFailureReason();
                log.warn("Payment simulation failed for transaction: {} - Reason: {}", transactionId, failureReason);
                PaymentResult result = PaymentResult.failure(transactionId, failureReason);
                log.info("PaymentResult.isSuccess(): {}", result.isSuccess());
                return result;
            }
            
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            log.error("Payment processing interrupted for transaction: {}", transactionId);
            return PaymentResult.failure(transactionId, "Payment processing interrupted");
        } catch (Exception e) {
            log.error("Payment processing error for transaction: {}", transactionId, e);
            return PaymentResult.failure(transactionId, "Payment processing error: " + e.getMessage());
        }
    }

    private String generateFailureReason() {
        String[] failureReasons = {
            "Insufficient funds",
            "Card declined",
            "Invalid card number",
            "Expired card",
            "Network timeout",
            "Bank server error",
            "Card blocked",
            "Daily limit exceeded"
        };
        
        return failureReasons[random.nextInt(failureReasons.length)];
    }

    public static class PaymentResult {
        private final PaymentStatus status;
        private final String transactionId;
        private final String message;
        private final String failureReason;

        private PaymentResult(PaymentStatus status, String transactionId, String message, String failureReason) {
            this.status = status;
            this.transactionId = transactionId;
            this.message = message;
            this.failureReason = failureReason;
        }

        public static PaymentResult success(String transactionId, String message) {
            return new PaymentResult(PaymentStatus.COMPLETED, transactionId, message, null);
        }

        public static PaymentResult failure(String transactionId, String failureReason) {
            return new PaymentResult(PaymentStatus.FAILED, transactionId, "Payment failed", failureReason);
        }

        public PaymentStatus getStatus() {
            return status;
        }

        public String getTransactionId() {
            return transactionId;
        }

        public String getMessage() {
            return message;
        }

        public String getFailureReason() {
            return failureReason;
        }

        public boolean isSuccess() {
            return status == PaymentStatus.COMPLETED;
        }
    }
}


