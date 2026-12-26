package com.booking.booking_service.controller;

import com.booking.booking_service.dto.BookingResponse;
import com.booking.booking_service.dto.CreateBookingRequest;
import com.booking.booking_service.entity.BookingStatus;
import com.booking.booking_service.service.BookingService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/bookings")
@RequiredArgsConstructor
@Slf4j
public class BookingController {

    private final BookingService bookingService;

    @PostMapping
    @PreAuthorize("hasAnyRole('USER', 'TRAVEL_AGENT')")
    public ResponseEntity<BookingResponse> createBooking(
            @Valid @RequestBody CreateBookingRequest request,
            @RequestAttribute("userId") Long userId,
            @RequestAttribute("userRole") String userRole,
            @RequestAttribute(value = "travelAgentId", required = false) Long travelAgentId,
            @RequestHeader(value = "Authorization", required = false) String authorizationHeader) {
        
        log.info("Creating booking request for user ID: {}", userId);
        BookingResponse response = bookingService.createBooking(request, userId, userRole, travelAgentId, authorizationHeader);
        return ResponseEntity.ok(response);
    }

    
    @PostMapping("/create")
    @PreAuthorize("hasAnyRole('USER', 'TRAVEL_AGENT')")
    public ResponseEntity<BookingResponse> createBookingWithAuth(
            @Valid @RequestBody CreateBookingRequest request,
            @RequestAttribute("userId") Long userId,
            @RequestAttribute("userRole") String userRole,
            @RequestAttribute(value = "travelAgentId", required = false) Long travelAgentId,
            @RequestHeader(value = "Authorization", required = false) String authorizationHeader) {
        
        log.info("Creating booking request for user ID: {}", userId);
        BookingResponse response = bookingService.createBooking(request, userId, userRole, travelAgentId, authorizationHeader);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/my-bookings")
    @PreAuthorize("hasAnyRole('USER', 'ADMIN', 'TRAVEL_AGENT')")
    public ResponseEntity<List<BookingResponse>> getMyBookings(
            @RequestAttribute("userId") Long userId,
            @RequestAttribute("userRole") String userRole,
            @RequestAttribute(value = "travelAgentId", required = false) Long travelAgentId) {
        
        log.info("Getting bookings for user ID: {} with role: {}", userId, userRole);
        
        List<BookingResponse> response;
        if ("TRAVEL_AGENT".equals(userRole)) {
            response = bookingService.getTravelAgentBookings(travelAgentId);
        } else {
            response = bookingService.getUserBookings(userId);
        }
        
        return ResponseEntity.ok(response);
    }

    @GetMapping("/internal/{id}")
    public ResponseEntity<BookingResponse> getBookingInternal(@PathVariable Long id) {
        log.info("Internal booking lookup for ID: {}", id);
        return ResponseEntity.ok(bookingService.getBookingInternal(id));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('USER', 'ADMIN', 'TRAVEL_AGENT')")
    public ResponseEntity<BookingResponse> getBookingById(
            @PathVariable Long id,
            @RequestAttribute("userId") Long userId,
            @RequestAttribute("userRole") String userRole,
            @RequestAttribute(value = "travelAgentId", required = false) Long travelAgentId) {
        
        log.info("Getting booking ID: {} for user: {}", id, userId);
        BookingResponse response = bookingService.getBookingById(id, userId, userRole, travelAgentId);
        return ResponseEntity.ok(response);
    }

    @PutMapping("/{id}/status")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<BookingResponse> updateBookingStatus(
            @PathVariable Long id,
            @RequestParam BookingStatus status,
            @RequestAttribute("userId") Long userId,
            @RequestAttribute("userRole") String userRole) {
        
        log.info("Updating booking status for ID: {} to {}", id, status);
        BookingResponse response = bookingService.updateBookingStatus(id, status, userId, userRole);
        return ResponseEntity.ok(response);
    }

    @PutMapping("/{id}/cancel")
    @PreAuthorize("hasAnyRole('USER', 'ADMIN', 'TRAVEL_AGENT')")
    public ResponseEntity<BookingResponse> cancelBooking(
            @PathVariable Long id,
            @RequestAttribute("userId") Long userId,
            @RequestAttribute("userRole") String userRole,
            @RequestAttribute(value = "travelAgentId", required = false) Long travelAgentId) {
        
        log.info("Cancelling booking ID: {} by user: {}", id, userId);
        BookingResponse response = bookingService.cancelBooking(id, userId, userRole, travelAgentId);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/admin/all")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<List<BookingResponse>> getAllBookings(
            @RequestAttribute("userId") Long userId,
            @RequestAttribute("userRole") String userRole) {
        log.info("Getting all bookings");
        List<BookingResponse> response = bookingService.getAllBookings(userId, userRole);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/admin/stats/count-by-status/{status}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<Long> getBookingCountByStatus(
            @PathVariable BookingStatus status,
            @RequestAttribute("userId") Long userId,
            @RequestAttribute("userRole") String userRole) {
        log.info("Getting booking count by status: {}", status);
        Long count = bookingService.getBookingCountByStatus(status, userId, userRole);
        return ResponseEntity.ok(count);
    }

    @GetMapping("/travel-agent/my-bookings")
    @PreAuthorize("hasRole('TRAVEL_AGENT')")
    public ResponseEntity<List<BookingResponse>> getTravelAgentBookings(
            @RequestAttribute("travelAgentId") Long travelAgentId) {
        
        log.info("Getting bookings for travel agent ID: {}", travelAgentId);
        List<BookingResponse> response = bookingService.getTravelAgentBookings(travelAgentId);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/travel-agent/bookings/by-status/{status}")
    @PreAuthorize("hasRole('TRAVEL_AGENT')")
    public ResponseEntity<List<BookingResponse>> getTravelAgentBookingsByStatus(
            @PathVariable BookingStatus status,
            @RequestAttribute("travelAgentId") Long travelAgentId) {
        
        log.info("Getting bookings for travel agent ID: {} with status: {}", travelAgentId, status);
        List<BookingResponse> response = bookingService.getTravelAgentBookingsByStatus(travelAgentId, status);
        return ResponseEntity.ok(response);
    }

    @PutMapping("/travel-agent/{id}/cancel")
    @PreAuthorize("hasRole('TRAVEL_AGENT')")
    public ResponseEntity<BookingResponse> cancelBookingByTravelAgent(
            @PathVariable Long id,
            @RequestAttribute("travelAgentId") Long travelAgentId) {
        
        log.info("Travel agent {} cancelling booking ID: {}", travelAgentId, id);
        BookingResponse response = bookingService.updateBookingStatusByTravelAgent(id, BookingStatus.CANCELLED, travelAgentId);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/travel-agent/create-for-client")
    @PreAuthorize("hasRole('TRAVEL_AGENT')")
    public ResponseEntity<BookingResponse> createBookingForClient(
            @Valid @RequestBody com.booking.booking_service.dto.CreateBookingForClientRequest request,
            @RequestAttribute("userId") Long agentId,
            @RequestAttribute(value = "travelAgentId", required = false) Long travelAgentId,
            @RequestHeader(value = "Authorization", required = false) String authorizationHeader) {
        
        log.info("Travel agent {} creating booking for client ID: {}", agentId, request.getClientUserId());
        BookingResponse response = bookingService.createBookingForClient(request, agentId, travelAgentId, authorizationHeader);
        return ResponseEntity.ok(response);
    }
}


