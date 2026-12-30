package com.booking.order_service.controller;

import com.booking.order_service.dto.*;
import com.booking.order_service.entity.PaymentStatus;
import com.booking.order_service.service.OrderService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/orders")
@RequiredArgsConstructor
@Slf4j
public class OrderController {

    private final OrderService orderService;

    @PostMapping
    @PreAuthorize("hasAnyRole('USER', 'ADMIN', 'TRAVEL_AGENT')")
    public ResponseEntity<OrderResponse> createOrder(
            @Valid @RequestBody CreateOrderRequest request,
            @RequestAttribute("userId") Long userId,
            @RequestAttribute("userRole") String userRole,
            @RequestAttribute(value = "travelAgentId", required = false) Long travelAgentId) {
        
        log.info("Creating order request for user ID: {}", userId);
        OrderResponse response = orderService.createOrder(request, userId, userRole, travelAgentId);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/hotel")
    @PreAuthorize("hasAnyRole('USER', 'ADMIN', 'TRAVEL_AGENT')")
    public ResponseEntity<OrderResponse> createHotelOrder(
            @Valid @RequestBody CreateHotelOrderRequest request,
            @RequestAttribute("userId") Long userId) {
        
        log.info("Creating hotel order request for user ID: {}", userId);
        OrderResponse response = orderService.createHotelOrder(request, userId);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/pay-booking")
    @PreAuthorize("hasAnyRole('USER', 'ADMIN', 'TRAVEL_AGENT')")
    public ResponseEntity<OrderResponse> payBooking(
            @Valid @RequestBody PayBookingRequest request,
            @RequestAttribute("userId") Long userId,
            @RequestAttribute("userRole") String userRole,
            @RequestAttribute(value = "travelAgentId", required = false) Long travelAgentId) {
        
        log.info("Processing payment for booking ID: {} by user: {}", request.getBookingId(), userId);
        OrderResponse response = orderService.payBooking(request, userId, userRole, travelAgentId);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('USER', 'ADMIN', 'TRAVEL_AGENT')")
    public ResponseEntity<OrderResponse> getOrderById(
            @PathVariable Long id,
            @RequestAttribute("userId") Long userId,
            @RequestAttribute("userRole") String userRole,
            @RequestAttribute(value = "travelAgentId", required = false) Long travelAgentId) {
        
        log.info("Getting order ID: {} for user: {}", id, userId);
        OrderResponse response = orderService.getOrderById(id, userId, userRole, travelAgentId);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/booking/{bookingId}")
    @PreAuthorize("hasAnyRole('USER', 'ADMIN', 'TRAVEL_AGENT')")
    public ResponseEntity<OrderResponse> getOrderByBookingId(
            @PathVariable Long bookingId,
            @RequestAttribute("userId") Long userId,
            @RequestAttribute("userRole") String userRole,
            @RequestAttribute(value = "travelAgentId", required = false) Long travelAgentId) {
        
        log.info("Getting order by booking ID: {} for user: {}", bookingId, userId);
        OrderResponse response = orderService.getOrderByBookingId(bookingId, userId, userRole, travelAgentId);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/my-orders")
    @PreAuthorize("hasAnyRole('USER', 'ADMIN', 'TRAVEL_AGENT')")
    public ResponseEntity<List<OrderResponse>> getMyOrders(
            @RequestAttribute("userId") Long userId,
            @RequestAttribute("userRole") String userRole,
            @RequestAttribute(value = "travelAgentId", required = false) Long travelAgentId) {
        
        log.info("Getting orders for user ID: {}", userId);
        List<OrderResponse> response = orderService.getMyOrders(userId, userRole, travelAgentId);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/{id}/payment")
    @PreAuthorize("hasAnyRole('USER', 'ADMIN', 'TRAVEL_AGENT')")
    public ResponseEntity<PaymentResponse> processPayment(
            @PathVariable Long id,
            @Valid @RequestBody PaymentRequest request,
            @RequestAttribute("userId") Long userId,
            @RequestAttribute("userRole") String userRole,
            @RequestAttribute(value = "travelAgentId", required = false) Long travelAgentId) {
        
        log.info("Processing payment for order ID: {} by user: {}", id, userId);
        request.setOrderId(id);
        PaymentResponse response = orderService.processPayment(request, userId, userRole, travelAgentId);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/{id}/payment/async")
    @PreAuthorize("hasAnyRole('USER', 'ADMIN', 'TRAVEL_AGENT')")
    public ResponseEntity<PaymentResponse> processPaymentAsync(
            @PathVariable Long id,
            @Valid @RequestBody PaymentRequest request,
            @RequestAttribute("userId") Long userId,
            @RequestAttribute("userRole") String userRole,
            @RequestAttribute(value = "travelAgentId", required = false) Long travelAgentId) {
        
        log.info("Processing payment asynchronously for order ID: {} by user: {}", id, userId);
        request.setOrderId(id);
        PaymentResponse response = orderService.processPaymentAsync(request, userId, userRole, travelAgentId);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/payment")
    @PreAuthorize("hasAnyRole('USER', 'ADMIN', 'TRAVEL_AGENT')")
    public ResponseEntity<PaymentResponse> processPaymentDirect(
            @Valid @RequestBody PaymentRequest request,
            @RequestAttribute("userId") Long userId,
            @RequestAttribute("userRole") String userRole,
            @RequestAttribute(value = "travelAgentId", required = false) Long travelAgentId) {
        
        log.info("Processing payment for order ID: {} by user: {}", request.getOrderId(), userId);
        PaymentResponse response = orderService.processPayment(request, userId, userRole, travelAgentId);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/admin/all")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<List<OrderResponse>> getAllOrders() {
        log.info("Getting all orders");
        List<OrderResponse> response = orderService.getAllOrders();
        return ResponseEntity.ok(response);
    }

    @GetMapping("/admin/paid")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<List<OrderResponse>> getPaidOrders() {
        log.info("Getting all paid orders");
        List<OrderResponse> response = orderService.getPaidOrders();
        return ResponseEntity.ok(response);
    }

    @GetMapping("/admin/pending")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<List<OrderResponse>> getPendingOrders() {
        log.info("Getting all pending orders");
        List<OrderResponse> response = orderService.getPendingOrders();
        return ResponseEntity.ok(response);
    }

    @GetMapping("/admin/stats/count-by-status/{status}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<Long> getOrderCountByPaymentStatus(@PathVariable PaymentStatus status) {
        log.info("Getting order count by payment status: {}", status);
        Long count = orderService.getOrderCountByPaymentStatus(status);
        return ResponseEntity.ok(count);
    }

    @GetMapping("/admin/stats")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Object> getAdminStats() {
        log.info("Getting admin order statistics");

        Long pendingCount = orderService.getOrderCountByPaymentStatus(PaymentStatus.PENDING);
        Long processingCount = orderService.getOrderCountByPaymentStatus(PaymentStatus.PROCESSING);
        Long completedCount = orderService.getOrderCountByPaymentStatus(PaymentStatus.COMPLETED);
        Long failedCount = orderService.getOrderCountByPaymentStatus(PaymentStatus.FAILED);
        Long refundedCount = orderService.getOrderCountByPaymentStatus(PaymentStatus.REFUNDED);
        
        return ResponseEntity.ok(new Object() {
            public final Long pending = pendingCount;
            public final Long processing = processingCount;
            public final Long completed = completedCount;
            public final Long failed = failedCount;
            public final Long refunded = refundedCount;
            public final Long total = pendingCount + processingCount + completedCount + failedCount + refundedCount;
        });
    }
}


