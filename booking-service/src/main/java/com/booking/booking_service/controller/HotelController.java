package com.booking.booking_service.controller;

import com.booking.booking_service.dto.*;
import com.booking.booking_service.service.HotelService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/hotels")
@RequiredArgsConstructor
@Slf4j
public class HotelController {

    private final HotelService hotelService;
    
    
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
    public ResponseEntity<HotelResponse> createHotel(@Valid @RequestBody CreateHotelRequest request) {
        log.info("Creating new hotel: {}", request.getName());
        HotelResponse response = hotelService.createHotel(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PutMapping("/admin/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<HotelResponse> updateHotel(
            @PathVariable Long id, 
            @Valid @RequestBody UpdateHotelRequest request) {
        log.info("Updating hotel ID: {}", id);
        HotelResponse response = hotelService.updateHotel(id, request);
        return ResponseEntity.ok(response);
    }

    @DeleteMapping("/admin/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<Void> deleteHotel(@PathVariable Long id) {
        log.info("Deleting hotel ID: {}", id);
        hotelService.deleteHotel(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/admin/rooms")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<RoomResponse> createRoom(@Valid @RequestBody CreateRoomRequest request) {
        log.info("Creating new room in hotel ID: {}", request.getHotelId());
        RoomResponse response = hotelService.createRoom(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PutMapping("/admin/rooms/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<RoomResponse> updateRoom(
            @PathVariable Long id, 
            @Valid @RequestBody UpdateRoomRequest request) {
        log.info("Updating room ID: {}", id);
        RoomResponse response = hotelService.updateRoom(id, request);
        return ResponseEntity.ok(response);
    }

    @DeleteMapping("/admin/rooms/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<Void> deleteRoom(@PathVariable Long id) {
        log.info("Deleting room ID: {}", id);
        hotelService.deleteRoom(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/admin/all")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<Page<HotelResponse>> getAllHotelsAdmin(Pageable pageable) {
        log.info("Getting all hotels (including inactive) for admin - page {}, size {}", pageable.getPageNumber(), pageable.getPageSize());
        Page<HotelResponse> response = hotelService.getAllHotelsAdmin(pageable);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/admin/{hotelId}/rooms/all")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<List<RoomResponse>> getAllHotelRoomsAdmin(@PathVariable Long hotelId) {
        log.info("Getting all rooms for hotel ID: {} (including unavailable)", hotelId);
        List<RoomResponse> response = hotelService.getAllHotelRoomsAdmin(hotelId);
        return ResponseEntity.ok(response);
    }
}


