package com.booking.booking_service.service;

import com.booking.booking_service.dto.*;
import com.booking.booking_service.entity.Booking;
import com.booking.booking_service.entity.Hotel;
import com.booking.booking_service.entity.HotelStatus;
import com.booking.booking_service.entity.Room;
import com.booking.booking_service.repository.BookingRepository;
import com.booking.booking_service.repository.HotelRepository;
import com.booking.booking_service.repository.RoomRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class HotelService {

    private final HotelRepository hotelRepository;
    private final RoomRepository roomRepository;
    private final BookingRepository bookingRepository;
    private final HotelIndexingService hotelIndexingService;

    @Transactional(readOnly = true)
    public Page<HotelResponse> getAllHotelsPublic(Pageable pageable) {
        log.info("Getting all active hotels (public access) - page {}, size {}", pageable.getPageNumber(), pageable.getPageSize());
        return hotelRepository.findByIsActiveTrue(pageable)
                .map(this::mapToHotelResponse);
    }

    @Transactional(readOnly = true)
    public Page<HotelResponse> getAllHotels(Pageable pageable) {
        log.info("Getting all active hotels - page {}, size {}", pageable.getPageNumber(), pageable.getPageSize());
        return hotelRepository.findByIsActiveTrue(pageable)
                .map(this::mapToHotelResponse);
    }

    @Transactional(readOnly = true)
    public HotelResponse getHotelById(Long id) {
        log.info("Getting hotel by ID: {}", id);
        Hotel hotel = hotelRepository.findByIdAndIsActiveTrue(id)
                .orElseThrow(() -> new IllegalArgumentException("Hotel not found"));
        return mapToHotelResponse(hotel);
    }

    @Transactional(readOnly = true)
    public List<HotelResponse> searchHotelsByCity(String city) {
        log.info("Searching hotels by city: {}", city);
        return hotelRepository.findByCityAndIsActiveTrue(city).stream()
                .map(this::mapToHotelResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<HotelResponse> searchHotelsByCountry(String country) {
        log.info("Searching hotels by country: {}", country);
        return hotelRepository.findByCountryAndIsActiveTrue(country).stream()
                .map(this::mapToHotelResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<HotelResponse> searchHotelsByName(String name) {
        log.info("Searching hotels by name: {}", name);
        return hotelRepository.findByNameContainingAndIsActiveTrue(name).stream()
                .map(this::mapToHotelResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<HotelResponse> searchHotelsByStarRating(Integer minStars) {
        log.info("Searching hotels by minimum star rating: {}", minStars);
        return hotelRepository.findByStarRatingGreaterThanEqualAndIsActiveTrue(minStars).stream()
                .map(this::mapToHotelResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<RoomResponse> getHotelRooms(Long hotelId) {
        log.info("Getting rooms for hotel ID: {}", hotelId);
        List<Room> rooms = roomRepository.findByHotelIdAndIsAvailableTrue(hotelId);
        return mapRoomsWithHoldInfo(rooms);
    }

    @Transactional(readOnly = true)
    public List<RoomResponse> getAvailableRoomsByOccupancy(Long hotelId, Integer occupancy) {
        log.info("Getting available rooms for hotel ID: {} with occupancy: {}", hotelId, occupancy);
        List<Room> rooms = roomRepository.findAvailableRoomsByHotelAndOccupancy(hotelId, occupancy);
        return mapRoomsWithHoldInfo(rooms);
    }

    private List<RoomResponse> mapRoomsWithHoldInfo(List<Room> rooms) {
        Map<String, List<Booking>> holdsByRoomNumber = activeHoldsByRoomNumber(rooms);
        return rooms.stream()
                .map(room -> {
                    RoomResponse response = mapToRoomResponse(room);
                    List<Booking> holds = holdsByRoomNumber.getOrDefault(room.getRoomNumber(), List.of());
                    response.setOnHold(!holds.isEmpty());
                    response.setHeldByUserIds(holds.stream()
                            .map(Booking::getUserId)
                            .distinct()
                            .collect(Collectors.toList()));
                    response.setHoldExpiresAt(holds.stream()
                            .map(Booking::getHoldExpiresAt)
                            .filter(java.util.Objects::nonNull)
                            .max(Comparator.naturalOrder())
                            .orElse(null));
                    return response;
                })
                .collect(Collectors.toList());
    }

    private Map<String, List<Booking>> activeHoldsByRoomNumber(List<Room> rooms) {
        if (rooms.isEmpty()) {
            return Map.of();
        }
        String hotelName = rooms.get(0).getHotel().getName();
        return bookingRepository.findActiveHotelHoldsByHotel(hotelName, LocalDateTime.now()).stream()
                .filter(booking -> booking.getRoomNumber() != null)
                .collect(Collectors.groupingBy(Booking::getRoomNumber));
    }

    @Transactional(readOnly = true)
    public List<CountryResponse> getPopularCountries() {
        log.info("Getting popular countries with ratings");
        return hotelRepository.findPopularCountries().stream()
                .map(this::mapToCountryResponse)
                .collect(Collectors.toList());
    }


    @Transactional(readOnly = true)
    public Page<HotelResponse> getAllHotelsAdmin(Pageable pageable, Long userId, String userRole) {
        if ("MANAGER".equals(userRole)) {
            log.info("Getting assigned hotels for manager ID: {}", userId);
            return hotelRepository.findByManagerId(userId, pageable)
                    .map(this::mapToHotelResponse);
        }
        log.info("Getting all hotels (including inactive) for admin - page {}, size {}", pageable.getPageNumber(), pageable.getPageSize());
        return hotelRepository.findAll(pageable)
                .map(this::mapToHotelResponse);
    }

    @Transactional(readOnly = true)
    public List<HotelResponse> getMyHotels(Long managerId) {
        log.info("Getting assigned hotels for manager ID: {}", managerId);
        return hotelRepository.findByManagerId(managerId).stream()
                .map(this::mapToHotelResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public HotelResponse getHotelByIdAny(Long id) {
        Hotel hotel = hotelRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Hotel not found"));
        return mapToHotelResponse(hotel);
    }

    @Transactional(readOnly = true)
    public HotelResponse getHotelByIdAdmin(Long id, Long userId, String userRole) {
        Hotel hotel = hotelRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Hotel not found"));
        assertHotelAccess(hotel, userId, userRole);
        return mapToHotelResponse(hotel);
    }

    @Transactional(readOnly = true)
    public List<HotelResponse> getHotelsByManager(Long managerId) {
        return hotelRepository.findByManagerId(managerId).stream()
                .map(this::mapToHotelResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<HotelResponse> getPendingHotels() {
        return hotelRepository.findByStatus(HotelStatus.PENDING).stream()
                .map(this::mapToHotelResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<RoomResponse> getAllHotelRoomsAdmin(Long hotelId, Long userId, String userRole) {
        Hotel hotel = hotelRepository.findById(hotelId)
                .orElseThrow(() -> new IllegalArgumentException("Hotel not found"));
        assertHotelAccess(hotel, userId, userRole);
        log.info("Getting all rooms for hotel ID: {} (including unavailable)", hotelId);
        return roomRepository.findByHotelId(hotelId).stream()
                .map(this::mapToRoomResponse)
                .collect(Collectors.toList());
    }

    @Transactional
    public HotelResponse createHotel(CreateHotelRequest request, Long userId, String userRole) {
        log.info("Creating new hotel: {}", request.getName());

        if ("MANAGER".equals(userRole)) {
            throw new AccessDeniedException("Managers cannot create hotels; ask an administrator to assign one");
        }
        HotelStatus status = request.getStatus() != null ? request.getStatus() : HotelStatus.PUBLISHED;
        Long managerId = request.getManagerId();

        Hotel hotel = Hotel.builder()
                .name(request.getName())
                .address(request.getAddress())
                .city(request.getCity())
                .country(request.getCountry())
                .description(request.getDescription())
                .rating(request.getRating())
                .starRating(request.getStarRating())
                .amenities(request.getAmenities())
                .photos(request.getPhotos())
                .contactPhone(request.getContactPhone())
                .contactEmail(request.getContactEmail())
                .website(request.getWebsite())
                .checkInTime(request.getCheckInTime())
                .checkOutTime(request.getCheckOutTime())
                .policies(request.getPolicies())
                .status(status)
                .managerId(managerId)
                .isActive(status == HotelStatus.PUBLISHED)
                .build();

        Hotel savedHotel = hotelRepository.save(hotel);
        log.info("Hotel created successfully with ID: {}", savedHotel.getId());

        afterCommit(() -> hotelIndexingService.indexHotel(savedHotel));

        return mapToHotelResponse(savedHotel);
    }

    @Transactional
    public HotelResponse updateHotel(Long id, UpdateHotelRequest request, Long userId, String userRole) {
        log.info("Updating hotel ID: {}", id);

        Hotel hotel = hotelRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Hotel not found"));
        assertHotelAccess(hotel, userId, userRole);

        if (request.getName() != null) hotel.setName(request.getName());
        if (request.getAddress() != null) hotel.setAddress(request.getAddress());
        if (request.getCity() != null) hotel.setCity(request.getCity());
        if (request.getCountry() != null) hotel.setCountry(request.getCountry());
        if (request.getDescription() != null) hotel.setDescription(request.getDescription());
        if (request.getRating() != null) hotel.setRating(request.getRating());
        if (request.getStarRating() != null) hotel.setStarRating(request.getStarRating());
        if (request.getAmenities() != null) hotel.setAmenities(request.getAmenities());
        if (request.getPhotos() != null) hotel.setPhotos(request.getPhotos());
        if (request.getContactPhone() != null) hotel.setContactPhone(request.getContactPhone());
        if (request.getContactEmail() != null) hotel.setContactEmail(request.getContactEmail());
        if (request.getWebsite() != null) hotel.setWebsite(request.getWebsite());
        if (request.getCheckInTime() != null) hotel.setCheckInTime(request.getCheckInTime());
        if (request.getCheckOutTime() != null) hotel.setCheckOutTime(request.getCheckOutTime());
        if (request.getPolicies() != null) hotel.setPolicies(request.getPolicies());

        if ("ADMIN".equals(userRole)) {
            if (request.getManagerId() != null) hotel.setManagerId(request.getManagerId());
            if (request.getIsActive() != null) {
                hotel.setIsActive(request.getIsActive());
                if (request.getIsActive() && hotel.getStatus() != HotelStatus.PUBLISHED) {
                    hotel.setStatus(HotelStatus.PUBLISHED);
                } else if (!request.getIsActive() && hotel.getStatus() == HotelStatus.PUBLISHED) {
                    hotel.setStatus(HotelStatus.DRAFT);
                }
            }
        }

        Hotel updatedHotel = hotelRepository.save(hotel);
        log.info("Hotel updated successfully");

        afterCommit(() -> hotelIndexingService.indexHotel(updatedHotel));

        return mapToHotelResponse(updatedHotel);
    }

    @Transactional
    public void deleteHotel(Long id, Long userId, String userRole) {
        log.info("Deleting hotel ID: {}", id);

        Hotel hotel = hotelRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Hotel not found"));
        assertHotelAccess(hotel, userId, userRole);
        if ("MANAGER".equals(userRole)
                && hotel.getStatus() != HotelStatus.DRAFT
                && hotel.getStatus() != HotelStatus.REJECTED) {
            throw new AccessDeniedException("Managers can only delete draft or rejected hotels");
        }
        assertNoActiveBookings(hotel);

        hotelRepository.delete(hotel);
        log.info("Hotel deleted successfully");

        afterCommit(() -> hotelIndexingService.removeHotel(id));
    }

    @Transactional
    public HotelResponse assignHotelManager(Long id, Long managerId) {
        Hotel hotel = hotelRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Hotel not found"));
        if (managerId == null) {
            throw new IllegalArgumentException("Manager ID is required");
        }
        hotel.setManagerId(managerId);
        Hotel saved = hotelRepository.save(hotel);
        afterCommit(() -> hotelIndexingService.indexHotel(saved));
        return mapToHotelResponse(saved);
    }

    @Transactional
    public HotelResponse submitHotelForReview(Long id, Long managerId) {
        Hotel hotel = hotelRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Hotel not found"));
        assertHotelAccess(hotel, managerId, "MANAGER");
        if (hotel.getStatus() == HotelStatus.PENDING) {
            return mapToHotelResponse(hotel);
        }
        if (hotel.getStatus() != HotelStatus.DRAFT && hotel.getStatus() != HotelStatus.REJECTED) {
            throw new IllegalArgumentException("Only draft or rejected hotels can be submitted for review");
        }
        hotel.setStatus(HotelStatus.PENDING);
        hotel.setIsActive(false);
        hotel.setReviewNotes(null);
        Hotel saved = hotelRepository.save(hotel);
        afterCommit(() -> hotelIndexingService.indexHotel(saved));
        return mapToHotelResponse(saved);
    }

    @Transactional
    public HotelResponse approveHotel(Long id) {
        Hotel hotel = hotelRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Hotel not found"));
        if (hotel.getStatus() != HotelStatus.PENDING) {
            throw new IllegalArgumentException("Only pending hotels can be approved");
        }
        hotel.setStatus(HotelStatus.PUBLISHED);
        hotel.setIsActive(true);
        hotel.setReviewNotes(null);
        Hotel saved = hotelRepository.save(hotel);
        afterCommit(() -> hotelIndexingService.indexHotel(saved));
        return mapToHotelResponse(saved);
    }

    @Transactional
    public HotelResponse rejectHotel(Long id, String reviewNotes) {
        Hotel hotel = hotelRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Hotel not found"));
        if (hotel.getStatus() != HotelStatus.PENDING) {
            throw new IllegalArgumentException("Only pending hotels can be rejected");
        }
        hotel.setStatus(HotelStatus.REJECTED);
        hotel.setIsActive(false);
        hotel.setReviewNotes(reviewNotes);
        Hotel saved = hotelRepository.save(hotel);
        afterCommit(() -> hotelIndexingService.indexHotel(saved));
        return mapToHotelResponse(saved);
    }

    @Transactional
    public RoomResponse createRoom(CreateRoomRequest request, Long userId, String userRole) {
        log.info("Creating new room in hotel ID: {}", request.getHotelId());

        Hotel hotel = hotelRepository.findById(request.getHotelId())
                .orElseThrow(() -> new IllegalArgumentException("Hotel not found"));
        assertHotelAccess(hotel, userId, userRole);

        if (roomRepository.findByHotelIdAndRoomNumber(request.getHotelId(), request.getRoomNumber()).isPresent()) {
            throw new IllegalArgumentException("Room number already exists in this hotel");
        }

        Room room = Room.builder()
                .hotel(hotel)
                .roomType(request.getRoomType())
                .roomNumber(request.getRoomNumber())
                .pricePerNight(request.getPricePerNight())
                .currency(request.getCurrency())
                .maxOccupancy(request.getMaxOccupancy())
                .description(request.getDescription())
                .amenities(request.getAmenities())
                .photos(request.getPhotos())
                .isAvailable(true)
                .build();

        Room savedRoom = roomRepository.save(room);
        log.info("Room created successfully with ID: {}", savedRoom.getId());

        return mapToRoomResponse(savedRoom);
    }

    @Transactional
    public RoomResponse updateRoom(Long id, UpdateRoomRequest request, Long userId, String userRole) {
        log.info("Updating room ID: {}", id);

        Room room = roomRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Room not found"));
        assertHotelAccess(room.getHotel(), userId, userRole);

        if (request.getRoomType() != null) room.setRoomType(request.getRoomType());
        if (request.getRoomNumber() != null) {
            Optional<Room> existingRoom = roomRepository.findByHotelIdAndRoomNumber(
                room.getHotel().getId(), request.getRoomNumber());
            if (existingRoom.isPresent() && !existingRoom.get().getId().equals(id)) {
                throw new IllegalArgumentException("Room number already exists in this hotel");
            }
            room.setRoomNumber(request.getRoomNumber());
        }

        if (request.getPricePerNight() != null) room.setPricePerNight(request.getPricePerNight());
        if (request.getCurrency() != null) room.setCurrency(request.getCurrency());
        if (request.getMaxOccupancy() != null) room.setMaxOccupancy(request.getMaxOccupancy());
        if (request.getDescription() != null) room.setDescription(request.getDescription());
        if (request.getAmenities() != null) room.setAmenities(request.getAmenities());
        if (request.getPhotos() != null) room.setPhotos(request.getPhotos());
        if (request.getIsAvailable() != null) room.setIsAvailable(request.getIsAvailable());

        Room updatedRoom = roomRepository.save(room);
        log.info("Room updated successfully");

        return mapToRoomResponse(updatedRoom);
    }

    @Transactional
    public void deleteRoom(Long id, Long userId, String userRole) {
        log.info("Deleting room ID: {}", id);

        Room room = roomRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Room not found"));
        assertHotelAccess(room.getHotel(), userId, userRole);
        assertNoActiveBookingsForRoom(room);

        roomRepository.delete(room);
        log.info("Room deleted successfully");
    }

    private void assertNoActiveBookings(Hotel hotel) {
        Long active = bookingRepository.countActiveBookingsForHotel(hotel.getId(), hotel.getName());
        if (active != null && active > 0) {
            throw new IllegalStateException("Hotel has " + active + " active booking(s) and cannot be deleted");
        }
    }

    private void assertNoActiveBookingsForRoom(Room room) {
        Long active = bookingRepository.countActiveBookingsForRoom(
                room.getHotel().getName(), room.getRoomNumber());
        if (active != null && active > 0) {
            throw new IllegalStateException("Room has " + active + " active booking(s) and cannot be deleted");
        }
    }

    private void assertHotelAccess(Hotel hotel, Long userId, String userRole) {
        if ("ADMIN".equals(userRole)) {
            return;
        }
        if ("MANAGER".equals(userRole) && hotel.getManagerId() != null && hotel.getManagerId().equals(userId)) {
            return;
        }
        throw new AccessDeniedException("You do not have access to this hotel");
    }

    private void afterCommit(Runnable action) {
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    action.run();
                }
            });
        } else {
            action.run();
        }
    }

    private HotelResponse mapToHotelResponse(Hotel hotel) {
        return HotelResponse.builder()
                .id(hotel.getId())
                .name(hotel.getName())
                .address(hotel.getAddress())
                .city(hotel.getCity())
                .country(hotel.getCountry())
                .description(hotel.getDescription())
                .rating(hotel.getRating())
                .starRating(hotel.getStarRating())
                .amenities(hotel.getAmenities())
                .photos(hotel.getPhotos())
                .contactPhone(hotel.getContactPhone())
                .contactEmail(hotel.getContactEmail())
                .website(hotel.getWebsite())
                .checkInTime(hotel.getCheckInTime())
                .checkOutTime(hotel.getCheckOutTime())
                .policies(hotel.getPolicies())
                .status(hotel.getStatus())
                .managerId(hotel.getManagerId())
                .reviewNotes(hotel.getReviewNotes())
                .isActive(hotel.getIsActive())
                .createdAt(hotel.getCreatedAt())
                .updatedAt(hotel.getUpdatedAt())
                .build();
    }

    private RoomResponse mapToRoomResponse(Room room) {
        return RoomResponse.builder()
                .id(room.getId())
                .hotelId(room.getHotel().getId())
                .roomType(room.getRoomType())
                .roomNumber(room.getRoomNumber())
                .pricePerNight(room.getPricePerNight())
                .currency(room.getCurrency())
                .maxOccupancy(room.getMaxOccupancy())
                .description(room.getDescription())
                .amenities(room.getAmenities())
                .photos(room.getPhotos())
                .isAvailable(room.getIsAvailable())
                .createdAt(room.getCreatedAt())
                .updatedAt(room.getUpdatedAt())
                .build();
    }

    private CountryResponse mapToCountryResponse(Object[] result) {
        String country = (String) result[0];
        String city = (String) result[1];
        Double averageRating = (Double) result[2];
        Long hotelCount = (Long) result[3];

        String description = getCountryDescription(country);

        String image = getCountryImage(country);
        
        return CountryResponse.builder()
                .country(country)
                .city(city)
                .averageRating(averageRating)
                .hotelCount(hotelCount.intValue())
                .image(image)
                .description(description)
                .build();
    }

    private String getCountryDescription(String country) {
        switch (country.toLowerCase()) {
            case "france":
                return "The City of Light";
            case "italy":
                return "The Eternal City";
            case "spain":
                return "Architecture and Culture";
            case "japan":
                return "Modern Metropolis";
            case "greece":
                return "Aegean Paradise";
            case "thailand":
                return "Tropical Adventure";
            default:
                return "Amazing Destination";
        }
    }

    private String getCountryImage(String country) {
        switch (country.toLowerCase()) {
            case "france":
                return "https://images.unsplash.com/photo-1502602898536-47ad22581b52?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=1000&q=80";
            case "italy":
                return "https://images.unsplash.com/photo-1552832230-c0197dd311b5?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=1000&q=80";
            case "spain":
                return "https://images.unsplash.com/photo-1539037116277-4db20889f2d4?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=1000&q=80";
            case "japan":
                return "https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=1000&q=80";
            case "greece":
                return "https://images.unsplash.com/photo-1570077188670-e3a8d69ac5ff?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=1000&q=80";
            case "thailand":
                return "https://images.unsplash.com/photo-1563492065-4c446dca84d1?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=1000&q=80";
            default:
                return "https://images.unsplash.com/photo-1488646954714-4c4b0b0b0b0b?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=1000&q=80";
        }
    }
}


