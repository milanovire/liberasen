package com.booking.booking_service.controller;

import com.booking.booking_service.dto.*;
import com.booking.booking_service.service.HotelPhotoService;
import com.booking.booking_service.service.HotelService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.io.InputStreamResource;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/hotels")
@RequiredArgsConstructor
@Slf4j
public class HotelController {

    private final HotelService hotelService;
    private final HotelPhotoService hotelPhotoService;

    @GetMapping("/public")
    public ResponseEntity<Page<HotelResponse>> getAllHotelsPublic(Pageable pageable) {
        log.info("Getting all hotels (public access) - page {}, size {}", pageable.getPageNumber(), pageable.getPageSize());
        Page<HotelResponse> response = hotelService.getAllHotelsPublic(pageable);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/public/{id}")
    public ResponseEntity<HotelResponse> getHotelByIdPublic(@PathVariable Long id) {
        log.info("Getting hotel by ID (public access): {}", id);
        HotelResponse response = hotelService.getHotelById(id);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/public/search/city/{city}")
    public ResponseEntity<List<HotelResponse>> searchHotelsByCityPublic(@PathVariable String city) {
        log.info("Searching hotels by city (public access): {}", city);
        List<HotelResponse> response = hotelService.searchHotelsByCity(city);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/public/search/country/{country}")
    public ResponseEntity<List<HotelResponse>> searchHotelsByCountryPublic(@PathVariable String country) {
        log.info("Searching hotels by country (public access): {}", country);
        List<HotelResponse> response = hotelService.searchHotelsByCountry(country);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/public/search/name/{name}")
    public ResponseEntity<List<HotelResponse>> searchHotelsByNamePublic(@PathVariable String name) {
        log.info("Searching hotels by name (public access): {}", name);
        List<HotelResponse> response = hotelService.searchHotelsByName(name);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/public/search/star-rating/{minStars}")
    public ResponseEntity<List<HotelResponse>> searchHotelsByStarRatingPublic(@PathVariable Integer minStars) {
        log.info("Searching hotels by minimum star rating (public access): {}", minStars);
        List<HotelResponse> response = hotelService.searchHotelsByStarRating(minStars);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/public/{hotelId}/rooms")
    public ResponseEntity<List<RoomResponse>> getHotelRoomsPublic(@PathVariable Long hotelId) {
        log.info("Getting rooms for hotel ID (public access): {}", hotelId);
        List<RoomResponse> response = hotelService.getHotelRooms(hotelId);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/public/{hotelId}/rooms/available")
    public ResponseEntity<List<RoomResponse>> getAvailableRoomsByOccupancyPublic(
            @PathVariable Long hotelId,
            @RequestParam(required = false) Integer occupancy) {

        log.info("Getting available rooms for hotel ID (public access): {} with occupancy: {}", hotelId, occupancy);
        List<RoomResponse> response = hotelService.getAvailableRoomsByOccupancy(hotelId, occupancy);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/public/{hotelId}/photos/{fileName}")
    public ResponseEntity<InputStreamResource> getHotelPhotoPublic(
            @PathVariable Long hotelId,
            @PathVariable String fileName) {
        return hotelPhotoService.getPhoto(hotelId, fileName);
    }

    @GetMapping("/public/countries")
    public ResponseEntity<List<CountryResponse>> getPopularCountries() {
        log.info("Getting popular countries with ratings");
        List<CountryResponse> response = hotelService.getPopularCountries();
        return ResponseEntity.ok(response);
    }

    @GetMapping
    public ResponseEntity<Page<HotelResponse>> getAllHotels(Pageable pageable) {
        log.info("Getting all hotels - page {}, size {}", pageable.getPageNumber(), pageable.getPageSize());
        Page<HotelResponse> response = hotelService.getAllHotels(pageable);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/{id}")
    public ResponseEntity<HotelResponse> getHotelById(@PathVariable Long id) {
        log.info("Getting hotel by ID: {}", id);
        HotelResponse response = hotelService.getHotelById(id);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/search/city/{city}")
    public ResponseEntity<List<HotelResponse>> searchHotelsByCity(@PathVariable String city) {
        log.info("Searching hotels by city: {}", city);
        List<HotelResponse> response = hotelService.searchHotelsByCity(city);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/search/country/{country}")
    public ResponseEntity<List<HotelResponse>> searchHotelsByCountry(@PathVariable String country) {
        log.info("Searching hotels by country: {}", country);
        List<HotelResponse> response = hotelService.searchHotelsByCountry(country);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/search/name/{name}")
    public ResponseEntity<List<HotelResponse>> searchHotelsByName(@PathVariable String name) {
        log.info("Searching hotels by name: {}", name);
        List<HotelResponse> response = hotelService.searchHotelsByName(name);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/search/star-rating/{minStars}")
    public ResponseEntity<List<HotelResponse>> searchHotelsByStarRating(@PathVariable Integer minStars) {
        log.info("Searching hotels by minimum star rating: {}", minStars);
        List<HotelResponse> response = hotelService.searchHotelsByStarRating(minStars);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/{hotelId}/rooms")
    public ResponseEntity<List<RoomResponse>> getHotelRooms(@PathVariable Long hotelId) {
        log.info("Getting rooms for hotel ID: {}", hotelId);
        List<RoomResponse> response = hotelService.getHotelRooms(hotelId);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/{hotelId}/rooms/available")
    public ResponseEntity<List<RoomResponse>> getAvailableRoomsByOccupancy(
            @PathVariable Long hotelId,
            @RequestParam(required = false) Integer occupancy) {

        log.info("Getting available rooms for hotel ID: {} with occupancy: {}", hotelId, occupancy);
        List<RoomResponse> response = hotelService.getAvailableRoomsByOccupancy(hotelId, occupancy);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/admin")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<HotelResponse> createHotel(
            @Valid @RequestBody CreateHotelRequest request,
            @RequestAttribute("userId") Long userId,
            @RequestAttribute("userRole") String userRole) {
        log.info("Creating new hotel: {}", request.getName());
        HotelResponse response = hotelService.createHotel(request, userId, userRole);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PutMapping("/admin/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<HotelResponse> updateHotel(
            @PathVariable Long id,
            @Valid @RequestBody UpdateHotelRequest request,
            @RequestAttribute("userId") Long userId,
            @RequestAttribute("userRole") String userRole) {
        log.info("Updating hotel ID: {}", id);
        HotelResponse response = hotelService.updateHotel(id, request, userId, userRole);
        return ResponseEntity.ok(response);
    }

    @DeleteMapping("/admin/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<Void> deleteHotel(
            @PathVariable Long id,
            @RequestAttribute("userId") Long userId,
            @RequestAttribute("userRole") String userRole) {
        log.info("Deleting hotel ID: {}", id);
        hotelService.deleteHotel(id, userId, userRole);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/admin/rooms")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<RoomResponse> createRoom(
            @Valid @RequestBody CreateRoomRequest request,
            @RequestAttribute("userId") Long userId,
            @RequestAttribute("userRole") String userRole) {
        log.info("Creating new room in hotel ID: {}", request.getHotelId());
        RoomResponse response = hotelService.createRoom(request, userId, userRole);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PutMapping("/admin/rooms/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<RoomResponse> updateRoom(
            @PathVariable Long id,
            @Valid @RequestBody UpdateRoomRequest request,
            @RequestAttribute("userId") Long userId,
            @RequestAttribute("userRole") String userRole) {
        log.info("Updating room ID: {}", id);
        RoomResponse response = hotelService.updateRoom(id, request, userId, userRole);
        return ResponseEntity.ok(response);
    }

    @DeleteMapping("/admin/rooms/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<Void> deleteRoom(
            @PathVariable Long id,
            @RequestAttribute("userId") Long userId,
            @RequestAttribute("userRole") String userRole) {
        log.info("Deleting room ID: {}", id);
        hotelService.deleteRoom(id, userId, userRole);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/admin/all")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<Page<HotelResponse>> getAllHotelsAdmin(
            Pageable pageable,
            @RequestAttribute("userId") Long userId,
            @RequestAttribute("userRole") String userRole) {
        log.info("Getting hotels for {} - page {}, size {}", userRole, pageable.getPageNumber(), pageable.getPageSize());
        Page<HotelResponse> response = hotelService.getAllHotelsAdmin(pageable, userId, userRole);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/admin/pending")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<HotelResponse>> getPendingHotels() {
        log.info("Getting hotels pending approval");
        return ResponseEntity.ok(hotelService.getPendingHotels());
    }

    @GetMapping("/admin/manager/{managerId}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<HotelResponse>> getHotelsByManager(@PathVariable Long managerId) {
        log.info("Getting hotels assigned to manager ID: {}", managerId);
        return ResponseEntity.ok(hotelService.getHotelsByManager(managerId));
    }

    @GetMapping("/admin/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<HotelResponse> getHotelByIdAdmin(
            @PathVariable Long id,
            @RequestAttribute("userId") Long userId,
            @RequestAttribute("userRole") String userRole) {
        log.info("Getting hotel ID: {} for {}", id, userRole);
        return ResponseEntity.ok(hotelService.getHotelByIdAdmin(id, userId, userRole));
    }

    @PutMapping("/admin/{id}/manager")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<HotelResponse> assignHotelManager(
            @PathVariable Long id,
            @RequestParam Long managerId) {
        log.info("Assigning hotel ID: {} to manager ID: {}", id, managerId);
        return ResponseEntity.ok(hotelService.assignHotelManager(id, managerId));
    }

    @PostMapping("/admin/{id}/approve")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<HotelResponse> approveHotel(@PathVariable Long id) {
        log.info("Approving hotel ID: {}", id);
        return ResponseEntity.ok(hotelService.approveHotel(id));
    }

    @PostMapping("/admin/{id}/reject")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<HotelResponse> rejectHotel(
            @PathVariable Long id,
            @RequestParam(required = false) String reviewNotes) {
        log.info("Rejecting hotel ID: {}", id);
        return ResponseEntity.ok(hotelService.rejectHotel(id, reviewNotes));
    }

    @PostMapping("/admin/{hotelId}/photos")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<HotelPhotoResponse> uploadHotelPhoto(
            @PathVariable Long hotelId,
            @RequestParam("file") MultipartFile file,
            @RequestAttribute("userId") Long userId,
            @RequestAttribute("userRole") String userRole) {
        log.info("Uploading photo for hotel ID: {}", hotelId);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(hotelPhotoService.uploadPhoto(hotelId, file, userId, userRole));
    }

    @DeleteMapping("/admin/{hotelId}/photos")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<Void> deleteHotelPhoto(
            @PathVariable Long hotelId,
            @RequestParam String photoUrl,
            @RequestAttribute("userId") Long userId,
            @RequestAttribute("userRole") String userRole) {
        hotelPhotoService.deletePhoto(hotelId, photoUrl, userId, userRole);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/admin/{hotelId}/rooms/all")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<List<RoomResponse>> getAllHotelRoomsAdmin(
            @PathVariable Long hotelId,
            @RequestAttribute("userId") Long userId,
            @RequestAttribute("userRole") String userRole) {
        log.info("Getting all rooms for hotel ID: {} (including unavailable)", hotelId);
        List<RoomResponse> response = hotelService.getAllHotelRoomsAdmin(hotelId, userId, userRole);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/manager/my-hotels")
    @PreAuthorize("hasRole('MANAGER')")
    public ResponseEntity<List<HotelResponse>> getMyHotels(@RequestAttribute("userId") Long userId) {
        log.info("Getting assigned hotels for manager ID: {}", userId);
        return ResponseEntity.ok(hotelService.getMyHotels(userId));
    }

    @GetMapping("/manager/{id}")
    @PreAuthorize("hasRole('MANAGER')")
    public ResponseEntity<HotelResponse> getMyHotelById(
            @PathVariable Long id,
            @RequestAttribute("userId") Long userId) {
        return ResponseEntity.ok(hotelService.getHotelByIdAdmin(id, userId, "MANAGER"));
    }

    @PostMapping("/manager")
    @PreAuthorize("hasRole('MANAGER')")
    public ResponseEntity<HotelResponse> createManagerHotel(
            @Valid @RequestBody CreateHotelRequest request,
            @RequestAttribute("userId") Long userId) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(hotelService.createHotel(request, userId, "MANAGER"));
    }

    @PutMapping("/manager/{id}")
    @PreAuthorize("hasRole('MANAGER')")
    public ResponseEntity<HotelResponse> updateManagerHotel(
            @PathVariable Long id,
            @Valid @RequestBody UpdateHotelRequest request,
            @RequestAttribute("userId") Long userId) {
        return ResponseEntity.ok(hotelService.updateHotel(id, request, userId, "MANAGER"));
    }

    @DeleteMapping("/manager/{id}")
    @PreAuthorize("hasRole('MANAGER')")
    public ResponseEntity<Void> deleteManagerHotel(
            @PathVariable Long id,
            @RequestAttribute("userId") Long userId) {
        hotelService.deleteHotel(id, userId, "MANAGER");
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/manager/{id}/submit")
    @PreAuthorize("hasRole('MANAGER')")
    public ResponseEntity<HotelResponse> submitManagerHotel(
            @PathVariable Long id,
            @RequestAttribute("userId") Long userId) {
        return ResponseEntity.ok(hotelService.submitHotelForReview(id, userId));
    }
}
