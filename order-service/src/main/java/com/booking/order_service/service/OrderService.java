package com.booking.order_service.service;

import com.booking.order_service.dto.*;
import com.booking.order_service.entity.Order;
import com.booking.order_service.entity.PaymentStatus;
import com.booking.order_service.repository.OrderRepository;
import com.booking.order_service.service.HotelValidationService;
import com.booking.order_service.service.HotelService;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.web.client.HttpStatusCodeException;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestTemplate;
import org.springframework.http.ResponseEntity;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.beans.factory.annotation.Qualifier;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class OrderService {

    private final OrderRepository orderRepository;
    private final PaymentSimulatorService paymentSimulatorService;
    private final KafkaProducerService kafkaProducerService;
    private final HotelValidationService hotelValidationService;
    private final HotelService hotelService;
    
    @Qualifier("interServiceRestTemplate")
    private final RestTemplate interServiceRestTemplate;
    private final ObjectMapper objectMapper;

    @Value("${booking.service.url}")
    private String bookingServiceUrl;

    @Value("${user.service.url}")
    private String userServiceUrl;

    public OrderResponse createOrder(CreateOrderRequest request, Long userId, String userRole, Long travelAgentId) {
        log.info("Creating order for user ID: {} with booking ID: {}", userId, request.getBookingId());

        BookingResponse bookingInfo = getBookingInfo(request.getBookingId());
        if (bookingInfo == null) {
            throw new IllegalArgumentException("Booking not found with ID: " + request.getBookingId());
        }
        authorizeBookingPayment(bookingInfo, userId, userRole, travelAgentId);

        if (bookingInfo.getPrice() == null) {
            throw new IllegalArgumentException("Booking price is not available for booking ID: " + request.getBookingId());
        }

        if (orderRepository.findByBookingId(request.getBookingId()).isPresent()) {
            throw new IllegalArgumentException("Order already exists for booking ID: " + request.getBookingId());
        }

        Order order = Order.builder()
                .bookingId(request.getBookingId())
                .userId(bookingInfo.getUserId())
                .travelAgentId(bookingInfo.getTravelAgentId())
                .amount(bookingInfo.getPrice())
                .currency(bookingInfo.getCurrency() != null ? bookingInfo.getCurrency() : request.getCurrency())
                .paymentStatus(PaymentStatus.PENDING)
                .paymentMethod(request.getPaymentMethod())
                .build();

        Order savedOrder = orderRepository.save(order);
        log.info("Order created successfully with ID: {}", savedOrder.getId());

        PaymentEvent paymentEvent = createPaymentEvent(savedOrder, savedOrder.getUserId());
        kafkaProducerService.sendPaymentCreatedEvent(paymentEvent);

        return mapToOrderResponse(savedOrder);
    }

    public OrderResponse createHotelOrder(CreateHotelOrderRequest request, Long userId) {
        log.info("Creating hotel order for user ID: {} with hotel ID: {} and room ID: {}", 
                userId, request.getHotelId(), request.getRoomId());

        if (!request.isValidNumberOfNights()) {
            throw new IllegalArgumentException("Number of nights must be between 1 and 30");
        }

        if (!hotelValidationService.validateRoomExists(request.getHotelId(), request.getRoomId())) {
            throw new IllegalArgumentException("Room with ID " + request.getRoomId() + 
                    " does not exist in hotel " + request.getHotelId());
        }

        RoomResponse roomInfo = hotelService.getRoomById(request.getHotelId(), request.getRoomId());
        if (roomInfo == null || roomInfo.getPricePerNight() == null) {
            throw new IllegalArgumentException("Room price information not available");
        }
        BigDecimal totalAmount = roomInfo.getPricePerNight().multiply(BigDecimal.valueOf(request.getNumberOfNights()));
        log.info("Calculated total amount: {} * {} nights = {}", roomInfo.getPricePerNight(), request.getNumberOfNights(), totalAmount);

        LocalDateTime checkInDate = request.getCheckInDate();
        LocalDateTime checkOutDate = request.getCheckOutDate();
        
        log.info("Calculated check-in date: {}, check-out date: {}", checkInDate, checkOutDate);

        String currency = roomInfo.getCurrency() != null ? roomInfo.getCurrency() : request.getCurrency();

        BookingResponse bookingInfo = createHotelBooking(request, roomInfo, totalAmount, currency, checkInDate, checkOutDate);
        Long bookingId = bookingInfo.getId();
        log.info("Created booking ID: {} in booking service for hotel order", bookingId);

        if (orderRepository.findByBookingId(bookingId).isPresent()) {
            throw new IllegalArgumentException("Order already exists for this hotel booking");
        }

        Order order = Order.builder()
                .bookingId(bookingId)
                .userId(bookingInfo.getUserId() != null ? bookingInfo.getUserId() : userId)
                .travelAgentId(bookingInfo.getTravelAgentId())
                .amount(totalAmount)
                .currency(currency)
                .paymentStatus(PaymentStatus.PENDING)
                .paymentMethod(request.getPaymentMethod())
                .build();

        Order savedOrder = orderRepository.save(order);
        log.info("Hotel order created successfully with ID: {}", savedOrder.getId());

        PaymentEvent paymentEvent = createPaymentEvent(savedOrder, savedOrder.getUserId());
        kafkaProducerService.sendPaymentCreatedEvent(paymentEvent);

        return mapToOrderResponse(savedOrder);
    }

    private BookingResponse createHotelBooking(CreateHotelOrderRequest request, RoomResponse roomInfo,
                                               BigDecimal totalAmount, String currency,
                                               LocalDateTime checkInDate, LocalDateTime checkOutDate) {
        CreateBookingRequest bookingRequest = CreateBookingRequest.builder()
                .bookingType("HOTEL")
                .hotelId(request.getHotelId())
                .roomId(request.getRoomId())
                .roomType(roomInfo.getRoomType())
                .roomNumber(roomInfo.getRoomNumber())
                .checkInDate(checkInDate)
                .checkOutDate(checkOutDate)
                .price(totalAmount)
                .currency(currency)
                .passengerCount(1)
                .build();

        String url = bookingServiceUrl + "/api/bookings";
        try {
            log.info("Creating hotel booking in booking service: {}", url);
            ResponseEntity<BookingResponse> response = interServiceRestTemplate.postForEntity(url, bookingRequest, BookingResponse.class);

            if (response.getStatusCode().is2xxSuccessful() && response.getBody() != null) {
                return response.getBody();
            }
            throw new IllegalStateException("Booking service returned " + response.getStatusCode());
        } catch (HttpStatusCodeException e) {
            String message = extractErrorMessage(e);
            log.error("Failed to create booking in booking service: {} - {}", e.getStatusCode(), message);
            throw new IllegalArgumentException(message);
        } catch (ResourceAccessException e) {
            log.error("Connection error creating booking in booking service: {}", e.getMessage());
            throw new RuntimeException("Cannot connect to booking service. Please check if booking-service is running on " + bookingServiceUrl);
        }
    }

    public OrderResponse payBooking(PayBookingRequest request, Long userId, String userRole, Long travelAgentId) {
        log.info("Processing payment for booking ID: {} by user: {}", request.getBookingId(), userId);
        
        BookingResponse bookingInfo = getBookingInfo(request.getBookingId());
        if (bookingInfo == null) {
            throw new IllegalArgumentException("Booking not found with ID: " + request.getBookingId());
        }
        if (bookingInfo.getStatus() != null
                && ("PAID".equals(bookingInfo.getStatus())
                    || "COMPLETED".equals(bookingInfo.getStatus())
                    || "CANCELLED".equals(bookingInfo.getStatus()))) {
            throw new IllegalArgumentException("Booking cannot be paid: status is " + bookingInfo.getStatus());
        }
        authorizeBookingPayment(bookingInfo, userId, userRole, travelAgentId);
        if (bookingInfo.getPrice() == null) {
            throw new IllegalArgumentException("Booking price is not available for booking ID: " + request.getBookingId());
        }
        if (orderRepository.findByBookingId(request.getBookingId()).isPresent()) {
            throw new IllegalArgumentException("Order already exists for booking ID: " + request.getBookingId());
        }

        Order order = Order.builder()
                .bookingId(request.getBookingId())
                .userId(bookingInfo.getUserId())
                .travelAgentId(bookingInfo.getTravelAgentId())
                .amount(bookingInfo.getPrice())
                .currency(bookingInfo.getCurrency() != null ? bookingInfo.getCurrency() : "USD")
                .paymentStatus(PaymentStatus.PENDING)
                .paymentMethod(request.getPaymentMethod())
                .build();

        Order savedOrder = orderRepository.save(order);
        log.info("Order created for booking ID: {} with order ID: {}", request.getBookingId(), savedOrder.getId());

        PaymentRequest paymentRequest = PaymentRequest.builder()
                .orderId(savedOrder.getId())
                .paymentMethod(request.getPaymentMethod())
                .build();

        PaymentResponse paymentResponse = processPayment(paymentRequest, userId, userRole, travelAgentId);
        
        return mapToOrderResponse(savedOrder);
    }

    private void authorizeBookingPayment(BookingResponse bookingInfo, Long userId, String userRole, Long travelAgentId) {
        if ("ADMIN".equals(userRole) || "MANAGER".equals(userRole)) {
            return;
        }
        if ("TRAVEL_AGENT".equals(userRole)) {
            Long effectiveAgentId = travelAgentId != null ? travelAgentId : userId;
            if (bookingInfo.getTravelAgentId() != null && bookingInfo.getTravelAgentId().equals(effectiveAgentId)) {
                return;
            }
            throw new IllegalArgumentException("Access denied to pay for this booking");
        }
        if (!bookingInfo.getUserId().equals(userId)) {
            throw new IllegalArgumentException("Access denied to pay for this booking");
        }
    }

    private boolean canAccessOrder(Order order, Long userId, String userRole, Long travelAgentId) {
        if ("ADMIN".equals(userRole) || "MANAGER".equals(userRole)) {
            return true;
        }
        if (order.getUserId() != null && order.getUserId().equals(userId)) {
            return true;
        }
        if ("TRAVEL_AGENT".equals(userRole)) {
            Long effectiveAgentId = travelAgentId != null ? travelAgentId : userId;
            return order.getTravelAgentId() != null && order.getTravelAgentId().equals(effectiveAgentId);
        }
        return false;
    }

    private void assertOrderAccess(Order order, Long userId, String userRole, Long travelAgentId) {
        if (!canAccessOrder(order, userId, userRole, travelAgentId)) {
            throw new IllegalArgumentException("Access denied to order");
        }
    }

    private BookingResponse getBookingInfo(Long bookingId) {
        try {
            log.info("Fetching booking info for ID: {} from URL: {}", bookingId, bookingServiceUrl + "/api/bookings/internal/" + bookingId);

            String url = bookingServiceUrl + "/api/bookings/internal/" + bookingId;
            ResponseEntity<BookingResponse> response = interServiceRestTemplate.getForEntity(url, BookingResponse.class);

            if (response.getStatusCode().is2xxSuccessful() && response.getBody() != null) {
                log.info("Successfully fetched booking info for ID: {}", bookingId);
                return response.getBody();
            }
            throw new IllegalStateException("Booking service returned " + response.getStatusCode());

        } catch (org.springframework.web.client.HttpClientErrorException.NotFound e) {
            log.warn("Booking {} not found in booking service", bookingId);
            return null;
        } catch (org.springframework.web.client.HttpClientErrorException.BadRequest e) {
            String message = extractErrorMessage(e);
            if (message != null && message.toLowerCase().contains("not found")) {
                log.warn("Booking {} not found in booking service", bookingId);
                return null;
            }
            log.error("Booking service error for ID {}: {} - {}", bookingId, e.getStatusCode(), message);
            throw new IllegalArgumentException(message);
        } catch (HttpStatusCodeException e) {
            String message = extractErrorMessage(e);
            log.error("Booking service error for ID {}: {} - {}", bookingId, e.getStatusCode(), message);
            throw new IllegalArgumentException(message);
        } catch (ResourceAccessException e) {
            log.error("Connection error fetching booking info for ID {}: {}", bookingId, e.getMessage());
            throw new RuntimeException("Cannot connect to booking service. Please check if booking-service is running on " + bookingServiceUrl);
        } catch (Exception e) {
            log.error("Unexpected error fetching booking info for ID {}: {}", bookingId, e.getMessage());
            throw new RuntimeException("Failed to fetch booking info: " + e.getMessage());
        }
    }

    private String extractErrorMessage(HttpStatusCodeException e) {
        try {
            JsonNode body = objectMapper.readTree(e.getResponseBodyAsString());
            if (body.hasNonNull("message")) {
                return body.get("message").asText();
            }
            if (body.hasNonNull("error")) {
                return body.get("error").asText();
            }
        } catch (Exception ignored) {
        }
        return "Booking service error: " + e.getStatusCode() + " " + e.getStatusText();
    }

    @Transactional(readOnly = true)
    public OrderResponse getOrderById(Long id, Long userId, String userRole, Long travelAgentId) {
        log.info("Getting order by ID: {} for user: {}", id, userId);
        
        Order order = orderRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Order not found"));

        assertOrderAccess(order, userId, userRole, travelAgentId);
        
        return mapToOrderResponse(order);
    }

    @Transactional(readOnly = true)
    public OrderResponse getOrderByBookingId(Long bookingId, Long userId, String userRole, Long travelAgentId) {
        log.info("Getting order by booking ID: {} for user: {}", bookingId, userId);
        
        Order order = orderRepository.findByBookingId(bookingId)
                .orElseThrow(() -> new IllegalArgumentException("Order not found for booking ID: " + bookingId));

        assertOrderAccess(order, userId, userRole, travelAgentId);
        
        return mapToOrderResponse(order);
    }

    @Transactional(readOnly = true)
    public List<OrderResponse> getUserOrders(Long userId) {
        log.info("Getting orders for user ID: {}", userId);
        return orderRepository.findByUserId(userId).stream()
                .map(this::mapToOrderResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<OrderResponse> getMyOrders(Long userId, String userRole, Long travelAgentId) {
        if ("TRAVEL_AGENT".equals(userRole)) {
            Long effectiveAgentId = travelAgentId != null ? travelAgentId : userId;
            log.info("Getting orders for travel agent ID: {}", effectiveAgentId);
            return orderRepository.findByTravelAgentId(effectiveAgentId).stream()
                    .map(this::mapToOrderResponse)
                    .collect(Collectors.toList());
        }
        return getUserOrders(userId);
    }

    @Transactional(readOnly = true)
    public List<OrderResponse> getPaidOrders() {
        log.info("Getting all paid orders");
        return orderRepository.findPaidOrders(PaymentStatus.COMPLETED).stream()
                .map(this::mapToOrderResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<OrderResponse> getPendingOrders() {
        log.info("Getting all pending orders");
        return orderRepository.findPendingOrders().stream()
                .map(this::mapToOrderResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<OrderResponse> getAllOrders() {
        log.info("Getting all orders");
        return orderRepository.findAll().stream()
                .map(this::mapToOrderResponse)
                .collect(Collectors.toList());
    }

    @Transactional
    public OrderResponse updateOrderStatus(Long orderId, PaymentStatus newStatus, Long userId) {
        log.info("Updating order status for order ID: {} to status: {} by user: {}", orderId, newStatus, userId);
        
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new IllegalArgumentException("Order not found"));
        
        PaymentStatus oldStatus = order.getPaymentStatus();
        order.setPaymentStatus(newStatus);

        if (newStatus == PaymentStatus.COMPLETED && order.getPaymentDate() == null) {
            order.setPaymentDate(LocalDateTime.now());
        }
        
        Order savedOrder = orderRepository.save(order);
        log.info("Order status updated from {} to {} for order ID: {}", oldStatus, newStatus, orderId);
        
        return mapToOrderResponse(savedOrder);
    }

    public PaymentResponse processPayment(PaymentRequest request, Long userId, String userRole, Long travelAgentId) {
        log.info("Processing payment for order ID: {} by user: {}", request.getOrderId(), userId);
        
        Order order = orderRepository.findById(request.getOrderId())
                .orElseThrow(() -> new IllegalArgumentException("Order not found"));

        assertOrderAccess(order, userId, userRole, travelAgentId);

        if (order.getPaymentStatus() == PaymentStatus.COMPLETED) {
            throw new IllegalArgumentException("Payment already completed for this order");
        }
        
        if (order.getPaymentStatus() == PaymentStatus.FAILED) {
            throw new IllegalArgumentException("Payment failed for this order. Cannot retry.");
        }

        String transactionId = generateTransactionId();

        order.setPaymentStatus(PaymentStatus.PROCESSING);
        order.setTransactionId(transactionId);
        order.setPaymentMethod(request.getPaymentMethod());
        orderRepository.save(order);
        
        try {
            PaymentSimulatorService.PaymentResult result = paymentSimulatorService.processPaymentSync(transactionId, request.getPaymentMethod());

            if (result.isSuccess()) {
                order.setPaymentStatus(PaymentStatus.COMPLETED);
                order.setPaymentDate(LocalDateTime.now());
                order.setPaymentReference(generatePaymentReference());
                order.setFailureReason(null);
            } else {
                order.setPaymentStatus(PaymentStatus.FAILED);
                order.setFailureReason(result.getFailureReason());
            }
            
            Order savedOrder = orderRepository.save(order);

            PaymentEvent paymentEvent = createPaymentEvent(savedOrder, savedOrder.getUserId());
            if (result.isSuccess()) {
                kafkaProducerService.sendPaymentCompletedEvent(paymentEvent);
            } else {
                kafkaProducerService.sendPaymentFailedEvent(paymentEvent);
            }
            
            log.info("Payment processed successfully for order ID: {} with status: {}", order.getId(), order.getPaymentStatus());
            log.info("PaymentResult success: {}, message: {}", result.isSuccess(), result.getMessage());
            
            PaymentResponse response = PaymentResponse.builder()
                    .orderId(order.getId())
                    .transactionId(transactionId)
                    .paymentStatus(order.getPaymentStatus())
                    .paymentReference(order.getPaymentReference())
                    .paymentDate(order.getPaymentDate())
                    .failureReason(order.getFailureReason())
                    .message(result.getMessage())
                    .success(result.isSuccess())
                    .build();
                    
            log.info("Returning PaymentResponse with success: {}", response.getSuccess());
            return response;
                    
        } catch (Exception e) {
            order.setPaymentStatus(PaymentStatus.FAILED);
            order.setFailureReason("Payment processing error: " + e.getMessage());
            orderRepository.save(order);
            
            log.error("Payment processing failed for order ID: {}", order.getId(), e);
            
            throw new RuntimeException("Payment processing failed: " + e.getMessage());
        }
    }

    public PaymentResponse processPaymentAsync(PaymentRequest request, Long userId, String userRole, Long travelAgentId) {
        log.info("Processing payment asynchronously for order ID: {} by user: {}", request.getOrderId(), userId);
        
        Order order = orderRepository.findById(request.getOrderId())
                .orElseThrow(() -> new IllegalArgumentException("Order not found"));

        assertOrderAccess(order, userId, userRole, travelAgentId);

        if (order.getPaymentStatus() == PaymentStatus.COMPLETED) {
            throw new IllegalArgumentException("Payment already completed for this order");
        }
        
        if (order.getPaymentStatus() == PaymentStatus.FAILED) {
            throw new IllegalArgumentException("Payment failed for this order. Cannot retry.");
        }

        String transactionId = generateTransactionId();

        order.setPaymentStatus(PaymentStatus.PROCESSING);
        order.setTransactionId(transactionId);
        order.setPaymentMethod(request.getPaymentMethod());
        orderRepository.save(order);

        paymentSimulatorService.processPaymentAsync(transactionId, request.getPaymentMethod())
                .thenAccept(result -> {
                    Order orderToUpdate = orderRepository.findById(order.getId()).orElse(null);
                    if (orderToUpdate != null) {
                        if (result.isSuccess()) {
                            orderToUpdate.setPaymentStatus(PaymentStatus.COMPLETED);
                            orderToUpdate.setPaymentDate(LocalDateTime.now());
                            orderToUpdate.setPaymentReference(generatePaymentReference());
                            orderToUpdate.setFailureReason(null);
                        } else {
                            orderToUpdate.setPaymentStatus(PaymentStatus.FAILED);
                            orderToUpdate.setFailureReason(result.getFailureReason());
                        }
                        
                        Order savedOrder = orderRepository.save(orderToUpdate);

                        PaymentEvent paymentEvent = createPaymentEvent(savedOrder, savedOrder.getUserId());
                        if (result.isSuccess()) {
                            kafkaProducerService.sendPaymentCompletedEvent(paymentEvent);
                        } else {
                            kafkaProducerService.sendPaymentFailedEvent(paymentEvent);
                        }
                        
                        log.info("Async payment processed for order ID: {} with status: {}", order.getId(), orderToUpdate.getPaymentStatus());
                    }
                })
                .exceptionally(throwable -> {
                    Order orderToUpdate = orderRepository.findById(order.getId()).orElse(null);
                    if (orderToUpdate != null) {
                        orderToUpdate.setPaymentStatus(PaymentStatus.FAILED);
                        orderToUpdate.setFailureReason("Payment processing error: " + throwable.getMessage());
                        orderRepository.save(orderToUpdate);
                        
                        log.error("Async payment processing failed for order ID: {}", order.getId(), throwable);
                    }
                    return null;
                });
        
        return PaymentResponse.builder()
                .orderId(order.getId())
                .transactionId(transactionId)
                .paymentStatus(PaymentStatus.PROCESSING)
                .message("Payment processing started asynchronously")
                .build();
    }

    @Transactional(readOnly = true)
    public Long getOrderCountByPaymentStatus(PaymentStatus paymentStatus) {
        return orderRepository.countByPaymentStatus(paymentStatus);
    }

    @Transactional(readOnly = true)
    public Long getUserOrderCountByPaymentStatus(Long userId, PaymentStatus paymentStatus) {
        return orderRepository.countByUserIdAndPaymentStatus(userId, paymentStatus);
    }

    private String generateTransactionId() {
        return "TXN_" + UUID.randomUUID().toString().replace("-", "").toUpperCase();
    }

    private String generatePaymentReference() {
        return "PAY_" + UUID.randomUUID().toString().replace("-", "").toUpperCase();
    }

    private PaymentEvent createPaymentEvent(Order order, Long userId) {
        PaymentEvent.PaymentEventBuilder builder = PaymentEvent.builder()
                .orderId(order.getId())
                .bookingId(order.getBookingId())
                .userId(userId)
                .amount(order.getAmount())
                .currency(order.getCurrency())
                .paymentStatus(order.getPaymentStatus())
                .paymentMethod(order.getPaymentMethod())
                .transactionId(order.getTransactionId())
                .paymentReference(order.getPaymentReference())
                .paymentDate(order.getPaymentDate())
                .failureReason(order.getFailureReason())
                .eventTimestamp(LocalDateTime.now());
        try {
            String url = userServiceUrl + "/api/users/internal/" + userId;

            log.info("Retrieving user details from user-service: {}", url);
            ResponseEntity<Map> response = interServiceRestTemplate.getForEntity(url, Map.class);

            if (response.getStatusCode().is2xxSuccessful() && response.getBody() != null) {
                Map<String, Object> userData = response.getBody();
                builder.userEmail((String) userData.get("email"))
                        .userFirstName((String) userData.get("firstName"))
                        .userLastName((String) userData.get("lastName"));
                log.info("Retrieved user details for PaymentEvent: userId={}", userId);
            } else {
                log.warn("Could not retrieve user details for userId: {} - response status: {}", userId, response.getStatusCode());
            }
        } catch (Exception e) {
            log.error("Failed to retrieve user details for userId: {}: {}", userId, e.getMessage());
        }

        return builder.build();
    }

    private OrderResponse mapToOrderResponse(Order order) {
        return OrderResponse.builder()
                .id(order.getId())
                .bookingId(order.getBookingId())
                .userId(order.getUserId())
                .travelAgentId(order.getTravelAgentId())
                .amount(order.getAmount())
                .currency(order.getCurrency())
                .paymentStatus(order.getPaymentStatus())
                .paymentMethod(order.getPaymentMethod())
                .transactionId(order.getTransactionId())
                .paymentReference(order.getPaymentReference())
                .paymentDate(order.getPaymentDate())
                .failureReason(order.getFailureReason())
                .createdAt(order.getCreatedAt())
                .updatedAt(order.getUpdatedAt())
                .build();
    }
}


