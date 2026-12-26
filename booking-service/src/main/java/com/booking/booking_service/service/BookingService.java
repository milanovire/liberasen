package com.booking.booking_service.service;

import com.booking.booking_service.dto.BookingEvent;
import com.booking.booking_service.dto.BookingResponse;
import com.booking.booking_service.dto.CreateBookingRequest;
import com.booking.booking_service.entity.Booking;
import com.booking.booking_service.entity.BookingStatus;
import com.booking.booking_service.entity.BookingType;
import com.booking.booking_service.entity.Hotel;
import com.booking.booking_service.entity.Room;
import com.booking.booking_service.repository.BookingRepository;
import com.booking.booking_service.repository.HotelRepository;
import com.booking.booking_service.repository.RoomRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class BookingService {

    private final BookingRepository bookingRepository;
    private final RoomRepository roomRepository;
    private final HotelRepository hotelRepository;
    private final KafkaProducerService kafkaProducerService;
    private final TravelAgentClientAccessService travelAgentClientAccessService;

    @Value("${booking.hold.duration-minutes:20}")
    private long holdDurationMinutes;

    @Value("${booking.hold.max-pending-per-room:1}")
    private long maxPendingHoldsPerRoom;

    public BookingResponse createBooking(CreateBookingRequest request, Long userId, String userRole, Long travelAgentId) {
        return createBooking(request, userId, userRole, travelAgentId, null);
    }

    public BookingResponse createBooking(CreateBookingRequest request, Long userId, String userRole, Long travelAgentId, String authorizationHeader) {
        log.info("Creating booking for user ID: {} with type: {}", userId, request.getBookingType());

        Long actualUserId = determineActualUserId(request, userId, userRole, travelAgentId);
        if ("TRAVEL_AGENT".equals(userRole) && request.getClientId() != null) {
            travelAgentClientAccessService.assertAgentCanAccessClient(request.getClientId(), authorizationHeader);
        }
        Hotel bookedHotel = resolveBookedHotel(request);
        if (bookedHotel != null) {
            request.setHotelName(bookedHotel.getName());
        }

        validateBookingAvailability(request, actualUserId);

        LocalDateTime holdExpiresAt = LocalDateTime.now().plusMinutes(holdDurationMinutes);

        Booking booking = Booking.builder()
                .userId(actualUserId)
                .bookingType(request.getBookingType())
                .status(BookingStatus.RESERVED)
                .bookingDate(LocalDateTime.now())
                .holdExpiresAt(holdExpiresAt)
                .checkInDate(request.getCheckInDate())
                .checkOutDate(request.getCheckOutDate())
                .departureDate(request.getDepartureDate())
                .arrivalDate(request.getArrivalDate())
                .originCity(request.getOriginCity())
                .destinationCity(request.getDestinationCity())
                .hotelId(bookedHotel != null ? bookedHotel.getId() : null)
                .hotelName(bookedHotel != null ? bookedHotel.getName() : request.getHotelName())
                .roomType(request.getRoomType())
                .roomNumber(request.getRoomNumber())
                .roomId(request.getRoomId())
                .travelerFirstName(request.getTravelerFirstName())
                .travelerLastName(request.getTravelerLastName())
                .travelerEmail(request.getTravelerEmail())
                .travelerPhone(request.getTravelerPhone())
                .flightNumber(request.getFlightNumber())
                .airline(request.getAirline())
                .taxiPickupAddress(request.getTaxiPickupAddress())
                .taxiDestinationAddress(request.getTaxiDestinationAddress())
                .price(request.getPrice())
                .currency(request.getCurrency())
                .passengerCount(request.getPassengerCount())
                .specialRequests(request.getSpecialRequests())
                .travelAgentId(travelAgentId)
                .build();

        Booking savedBooking = bookingRepository.save(booking);
        log.info("Booking created successfully with ID: {}", savedBooking.getId());

        if (request.getBookingType() == BookingType.HOTEL && request.getRoomNumber() != null) {
            updateRoomAvailability(request.getHotelName(), request.getRoomNumber(), false);
        }

        BookingEvent bookingEvent = createBookingEvent(savedBooking, actualUserId);
        kafkaProducerService.sendBookingCreatedEvent(bookingEvent);

        return mapToBookingResponse(savedBooking);
    }


    @Transactional(readOnly = true)
    public List<BookingResponse> getUserBookings(Long userId) {
        log.info("Getting bookings for user ID: {}", userId);
        return bookingRepository.findByUserId(userId).stream()
                .map(this::mapToBookingResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<BookingResponse> getTravelAgentClientBookings(Long travelAgentId) {
        log.info("Getting client bookings for travel agent ID: {}", travelAgentId);
        return bookingRepository.findByTravelAgentId(travelAgentId).stream()
                .map(this::mapToBookingResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<BookingResponse> getAllBookings(Long userId, String userRole) {
        log.info("Getting bookings for role: {}", userRole);
        List<Booking> bookings = bookingRepository.findAll();
        if ("MANAGER".equals(userRole)) {
            ManagerHotelScope scope = managerHotelScope(userId);
            bookings = bookings.stream()
                    .filter(booking -> isBookingInManagerScope(booking, scope))
                    .collect(Collectors.toList());
        }
        return bookings.stream()
                .map(this::mapToBookingResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public BookingResponse getBookingInternal(Long id) {
        Booking booking = bookingRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Booking not found"));
        return mapToBookingResponse(booking);
    }

    @Transactional(readOnly = true)
    public BookingResponse getBookingById(Long id, Long userId, String userRole, Long travelAgentId) {
        log.info("Getting booking by ID: {} for user: {}", id, userId);
        
        Booking booking;
        if ("ADMIN".equals(userRole) || "MANAGER".equals(userRole)) {
            booking = bookingRepository.findById(id)
                    .orElseThrow(() -> new IllegalArgumentException("Booking not found"));
        } else if ("TRAVEL_AGENT".equals(userRole)) {
            booking = bookingRepository.findByTravelAgentIdAndId(travelAgentId, id)
                    .orElseThrow(() -> new IllegalArgumentException("Booking not found or access denied"));
        } else {
            booking = bookingRepository.findByUserIdAndId(userId, id)
                    .orElseThrow(() -> new IllegalArgumentException("Booking not found or access denied"));
        }

        if ("MANAGER".equals(userRole)) {
            assertManagerBookingAccess(booking, userId);
        }

        return mapToBookingResponse(booking);
    }

    public BookingResponse updateBookingStatus(Long id, BookingStatus newStatus, Long userId, String userRole) {
        log.info("Updating booking status for ID: {} to {}", id, newStatus);
        
        Booking booking = bookingRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Booking not found"));

        if ("MANAGER".equals(userRole)) {
            assertManagerBookingAccess(booking, userId);
        }
        validateStatusChangePermission(booking, newStatus, userRole);
        
        BookingStatus oldStatus = booking.getStatus();
        booking.setStatus(newStatus);
        
        Booking savedBooking = bookingRepository.save(booking);

        BookingEvent bookingEvent = createBookingEvent(savedBooking, booking.getUserId());
        if (newStatus == BookingStatus.CONFIRMED && oldStatus != BookingStatus.CONFIRMED) {
            kafkaProducerService.sendBookingConfirmedEvent(bookingEvent);
        } else if (newStatus == BookingStatus.CANCELLED && oldStatus != BookingStatus.CANCELLED) {
            kafkaProducerService.sendBookingCancelledEvent(bookingEvent);
        }
        
        log.info("Booking status updated successfully for ID: {}", id);
        return mapToBookingResponse(savedBooking);
    }

    public BookingResponse cancelBooking(Long id, Long userId, String userRole, Long travelAgentId) {
        log.info("Cancelling booking ID: {} by user: {}", id, userId);
        
        Booking booking;
        if ("ADMIN".equals(userRole) || "MANAGER".equals(userRole)) {
            booking = bookingRepository.findById(id)
                    .orElseThrow(() -> new IllegalArgumentException("Booking not found"));
        } else if ("TRAVEL_AGENT".equals(userRole)) {
            booking = bookingRepository.findByTravelAgentIdAndId(travelAgentId, id)
                    .orElseThrow(() -> new IllegalArgumentException("Booking not found or access denied"));
        } else {
            booking = bookingRepository.findByUserIdAndId(userId, id)
                    .orElseThrow(() -> new IllegalArgumentException("Booking not found or access denied"));
        }

        if ("MANAGER".equals(userRole)) {
            assertManagerBookingAccess(booking, userId);
        }

        if (booking.getStatus() == BookingStatus.PAID) {
            throw new IllegalArgumentException("Cannot cancel paid booking");
        }
        
        booking.setStatus(BookingStatus.CANCELLED);
        Booking savedBooking = bookingRepository.save(booking);

        BookingEvent bookingEvent = createBookingEvent(savedBooking, booking.getUserId());
        kafkaProducerService.sendBookingCancelledEvent(bookingEvent);
        
        log.info("Booking cancelled successfully for ID: {}", id);
        return mapToBookingResponse(savedBooking);
    }

    @Transactional(readOnly = true)
    public Long getBookingCountByStatus(BookingStatus status) {
        return bookingRepository.countByStatus(status);
    }

    @Transactional(readOnly = true)
    public Long getBookingCountByStatus(BookingStatus status, Long userId, String userRole) {
        if (!"MANAGER".equals(userRole)) {
            return bookingRepository.countByStatus(status);
        }
        ManagerHotelScope scope = managerHotelScope(userId);
        return bookingRepository.findAll().stream()
                .filter(booking -> booking.getStatus() == status)
                .filter(booking -> isBookingInManagerScope(booking, scope))
                .count();
    }

    @Transactional(readOnly = true)
    public Long getBookingCountByTypeAndStatus(BookingType bookingType, BookingStatus status) {
        return bookingRepository.countByBookingTypeAndStatus(bookingType, status);
    }

    @Transactional(readOnly = true)
    public List<BookingResponse> getTravelAgentBookings(Long travelAgentId) {
        log.info("Getting bookings for travel agent ID: {}", travelAgentId);
        return bookingRepository.findByTravelAgentId(travelAgentId).stream()
                .map(this::mapToBookingResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<BookingResponse> getTravelAgentBookingsByStatus(Long travelAgentId, BookingStatus status) {
        log.info("Getting bookings for travel agent ID: {} with status: {}", travelAgentId, status);
        return bookingRepository.findByTravelAgentIdAndStatus(travelAgentId, status).stream()
                .map(this::mapToBookingResponse)
                .collect(Collectors.toList());
    }

    @Transactional
    public BookingResponse updateBookingStatusByTravelAgent(Long bookingId, BookingStatus newStatus, Long travelAgentId) {
        log.info("Travel agent {} updating booking {} status to {}", travelAgentId, bookingId, newStatus);
        
        Booking booking = bookingRepository.findByTravelAgentIdAndId(travelAgentId, bookingId)
                .orElseThrow(() -> new IllegalArgumentException("Booking not found or access denied"));

        if (newStatus != BookingStatus.CANCELLED) {
            throw new IllegalArgumentException("Travel agents can only cancel bookings");
        }
        
        booking.setStatus(newStatus);
        Booking updatedBooking = bookingRepository.save(booking);

        BookingEvent bookingEvent = createBookingEvent(updatedBooking, booking.getUserId());
        kafkaProducerService.sendBookingUpdatedEvent(bookingEvent);
        
        return mapToBookingResponse(updatedBooking);
    }

    public BookingResponse createBookingForClient(
            com.booking.booking_service.dto.CreateBookingForClientRequest request,
            Long agentId,
            Long travelAgentId) {
        return createBookingForClient(request, agentId, travelAgentId, null);
    }

    public BookingResponse createBookingForClient(
            com.booking.booking_service.dto.CreateBookingForClientRequest request,
            Long agentId,
            Long travelAgentId,
            String authorizationHeader) {
        log.info("Travel agent {} creating booking for client ID: {}", agentId, request.getClientUserId());

        travelAgentClientAccessService.assertAgentCanAccessClient(request.getClientUserId(), authorizationHeader);

        Room room = roomRepository.findById(request.getRoomId())
                .orElseThrow(() -> new IllegalArgumentException("Room not found"));

        if (room.getHotel() == null || !request.getHotelId().equals(room.getHotel().getId())) {
            throw new IllegalArgumentException("Room does not belong to the selected hotel");
        }
        if (!Boolean.TRUE.equals(room.getIsAvailable())) {
            throw new IllegalArgumentException("Room is not available");
        }
        if (!request.getCheckOutDate().isAfter(request.getCheckInDate())) {
            throw new IllegalArgumentException("Check-out date must be after check-in date");
        }
        int guests = request.getNumberOfGuests() == null ? 1 : request.getNumberOfGuests();
        if (room.getMaxOccupancy() != null && guests > room.getMaxOccupancy()) {
            throw new IllegalArgumentException("Number of guests exceeds room capacity");
        }

        List<Booking> conflicts = bookingRepository.findConflictingHotelBookings(
                room.getHotel().getName(), room.getRoomNumber(),
                request.getCheckInDate().atStartOfDay(), request.getCheckOutDate().atStartOfDay());
        if (!conflicts.isEmpty()) {
            throw new IllegalArgumentException("Room is not available for the selected dates");
        }
        validateHotelHoldLimit(room.getHotel().getName(), room.getRoomNumber(), request.getClientUserId());

        long nights = java.time.temporal.ChronoUnit.DAYS.between(request.getCheckInDate(), request.getCheckOutDate());
        BigDecimal totalPrice = room.getPricePerNight() == null
                ? BigDecimal.ZERO
                : room.getPricePerNight().multiply(BigDecimal.valueOf(nights));

        Booking booking = Booking.builder()
                .userId(request.getClientUserId())
                .bookingType(BookingType.HOTEL)
                .status(BookingStatus.RESERVED)
                .bookingDate(LocalDateTime.now())
                .holdExpiresAt(LocalDateTime.now().plusMinutes(holdDurationMinutes))
                .checkInDate(request.getCheckInDate().atStartOfDay())
                .checkOutDate(request.getCheckOutDate().atStartOfDay())
                .hotelId(room.getHotel().getId())
                .hotelName(room.getHotel().getName())
                .roomType(room.getRoomType())
                .roomNumber(room.getRoomNumber())
                .roomId(room.getId())
                .travelerFirstName(request.getTravelerFirstName())
                .travelerLastName(request.getTravelerLastName())
                .travelerEmail(request.getTravelerEmail())
                .travelerPhone(request.getTravelerPhone())
                .price(totalPrice)
                .currency(room.getCurrency())
                .passengerCount(guests)
                .specialRequests(request.getSpecialRequests())
                .travelAgentId(travelAgentId != null ? travelAgentId : agentId)
                .build();

        Booking savedBooking = bookingRepository.save(booking);
        log.info("Booking created for client successfully with ID: {}", savedBooking.getId());

        room.setIsAvailable(false);
        roomRepository.save(room);

        BookingEvent bookingEvent = createBookingEvent(savedBooking, request.getClientUserId());
        kafkaProducerService.sendBookingCreatedEvent(bookingEvent);

        return mapToBookingResponse(savedBooking);
    }

    private void validateBookingAvailability(CreateBookingRequest request, Long userId) {
        log.info("Validating booking availability for type: {}", request.getBookingType());

        if (request.getBookingType() == BookingType.HOTEL) {
            validateHotelRoomAvailability(request, userId);
        }
    }

    private void validateHotelRoomAvailability(CreateBookingRequest request, Long userId) {
        if (request.getRoomNumber() == null || request.getHotelName() == null) {
            throw new IllegalArgumentException("Room number and hotel name are required for hotel booking");
        }

        if (request.getCheckInDate() == null || request.getCheckOutDate() == null) {
            throw new IllegalArgumentException("Check-in and check-out dates are required for hotel booking");
        }

        log.info("Validating hotel room availability for room: {} in hotel: {} from {} to {}",
                request.getRoomNumber(), request.getHotelName(),
                request.getCheckInDate(), request.getCheckOutDate());

        List<Booking> conflictingBookings = bookingRepository.findConflictingHotelBookings(
                request.getHotelName(),
                request.getRoomNumber(),
                request.getCheckInDate(),
                request.getCheckOutDate()
        );

        if (!conflictingBookings.isEmpty()) {
            throw new IllegalArgumentException("Room is not available for the selected dates. " +
                    "Conflicting bookings found: " + conflictingBookings.size());
        }

        validateHotelHoldLimit(request.getHotelName(), request.getRoomNumber(), userId);

        log.info("Hotel room availability validation passed");
    }

    private void validateHotelHoldLimit(String hotelName, String roomNumber, Long userId) {
        Long activeHolds = bookingRepository.countActiveHotelHolds(
                hotelName, roomNumber, LocalDateTime.now(), userId);

        if (activeHolds >= maxPendingHoldsPerRoom) {
            throw new IllegalArgumentException("Room is currently on hold by another user. " +
                    "Please try again later or choose a different room.");
        }
    }

    @Scheduled(fixedDelayString = "${booking.hold.expiry-check-ms:60000}")
    @Transactional
    public void expireOverdueHolds() {
        List<Booking> expiredHolds = bookingRepository.findExpiredHolds(LocalDateTime.now());
        if (expiredHolds.isEmpty()) {
            return;
        }

        log.info("Expiring {} overdue booking holds", expiredHolds.size());
        for (Booking booking : expiredHolds) {
            booking.setStatus(BookingStatus.CANCELLED);
            bookingRepository.save(booking);

            BookingEvent bookingEvent = createBookingEvent(booking, booking.getUserId());
            kafkaProducerService.sendBookingCancelledEvent(bookingEvent);
        }
    }
    
    private void updateRoomAvailability(String hotelName, String roomNumber, boolean isAvailable) {
        log.info("Updating room availability: {} in hotel: {} to {}", roomNumber, hotelName, isAvailable);
    }

    private Hotel resolveBookedHotel(CreateBookingRequest request) {
        if (request.getBookingType() != BookingType.HOTEL || request.getHotelId() == null) {
            return null;
        }
        Hotel hotel = hotelRepository.findById(request.getHotelId())
                .orElseThrow(() -> new IllegalArgumentException("Hotel not found"));
        if (!Boolean.TRUE.equals(hotel.getIsActive())) {
            throw new IllegalArgumentException("Hotel is not available for booking");
        }
        return hotel;
    }

    private Long determineActualUserId(CreateBookingRequest request, Long userId, String userRole, Long travelAgentId) {
        if ("TRAVEL_AGENT".equals(userRole) && request.getClientId() != null) {
            return request.getClientId();
        }
        return userId;
    }

    private void validateStatusChangePermission(Booking booking, BookingStatus newStatus, String userRole) {
        if (!"ADMIN".equals(userRole) && !"MANAGER".equals(userRole)) {
            throw new IllegalArgumentException("Insufficient permissions to change booking status");
        }
    }

    BookingEvent createBookingEvent(Booking booking, Long userId) {
        return BookingEvent.builder()
                .bookingId(booking.getId())
                .userId(userId)
                .bookingType(booking.getBookingType())
                .status(booking.getStatus())
                .bookingDate(booking.getBookingDate())
                .checkInDate(booking.getCheckInDate())
                .checkOutDate(booking.getCheckOutDate())
                .departureDate(booking.getDepartureDate())
                .arrivalDate(booking.getArrivalDate())
                .originCity(booking.getOriginCity())
                .destinationCity(booking.getDestinationCity())
                .hotelName(booking.getHotelName())
                .roomType(booking.getRoomType())
                .roomNumber(booking.getRoomNumber())
                .flightNumber(booking.getFlightNumber())
                .airline(booking.getAirline())
                .taxiPickupAddress(booking.getTaxiPickupAddress())
                .taxiDestinationAddress(booking.getTaxiDestinationAddress())
                .price(booking.getPrice())
                .currency(booking.getCurrency())
                .passengerCount(booking.getPassengerCount())
                .specialRequests(booking.getSpecialRequests())
                .travelAgentId(booking.getTravelAgentId())
                .eventTimestamp(LocalDateTime.now())
                .build();
    }

    private record ManagerHotelScope(Set<Long> hotelIds, Set<String> hotelNames) {
    }

    private ManagerHotelScope managerHotelScope(Long managerId) {
        List<Hotel> hotels = hotelRepository.findByManagerId(managerId);
        return new ManagerHotelScope(
                hotels.stream().map(Hotel::getId).collect(Collectors.toSet()),
                hotels.stream().map(Hotel::getName).collect(Collectors.toSet())
        );
    }

    private boolean isBookingInManagerScope(Booking booking, ManagerHotelScope scope) {
        if (booking.getBookingType() != BookingType.HOTEL) {
            return false;
        }
        return (booking.getHotelId() != null && scope.hotelIds().contains(booking.getHotelId()))
                || (booking.getHotelName() != null && scope.hotelNames().contains(booking.getHotelName()));
    }

    private void assertManagerBookingAccess(Booking booking, Long managerId) {
        if (!isBookingInManagerScope(booking, managerHotelScope(managerId))) {
            throw new AccessDeniedException("Booking does not belong to an assigned hotel");
        }
    }

    private BookingResponse mapToBookingResponse(Booking booking) {
        return BookingResponse.builder()
                .id(booking.getId())
                .userId(booking.getUserId())
                .bookingType(booking.getBookingType())
                .status(booking.getStatus())
                .bookingDate(booking.getBookingDate())
                .checkInDate(booking.getCheckInDate())
                .checkOutDate(booking.getCheckOutDate())
                .departureDate(booking.getDepartureDate())
                .arrivalDate(booking.getArrivalDate())
                .originCity(booking.getOriginCity())
                .destinationCity(booking.getDestinationCity())
                .hotelId(booking.getHotelId())
                .hotelName(booking.getHotelName())
                .roomType(booking.getRoomType())
                .roomNumber(booking.getRoomNumber())
                .roomId(booking.getRoomId())
                .travelerFirstName(booking.getTravelerFirstName())
                .travelerLastName(booking.getTravelerLastName())
                .travelerEmail(booking.getTravelerEmail())
                .travelerPhone(booking.getTravelerPhone())
                .flightNumber(booking.getFlightNumber())
                .airline(booking.getAirline())
                .taxiPickupAddress(booking.getTaxiPickupAddress())
                .taxiDestinationAddress(booking.getTaxiDestinationAddress())
                .price(booking.getPrice())
                .currency(booking.getCurrency())
                .passengerCount(booking.getPassengerCount())
                .specialRequests(booking.getSpecialRequests())
                .travelAgentId(booking.getTravelAgentId())
                .holdExpiresAt(booking.getHoldExpiresAt())
                .createdAt(booking.getCreatedAt())
                .updatedAt(booking.getUpdatedAt())
                .build();
    }
}


