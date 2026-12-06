package com.booking.booking_service.service;

import com.booking.booking_service.dto.HotelSearchDocument;
import com.booking.booking_service.dto.IndexDocumentRequest;
import com.booking.booking_service.entity.Hotel;
import com.booking.booking_service.repository.HotelRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Service;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Slf4j
public class HotelIndexingService {

    static final String HOTEL_ID_PREFIX = "hotel:";

    private final HotelRepository hotelRepository;
    private final SearchService searchService;

    @EventListener(ApplicationReadyEvent.class)
    public void onApplicationReady() {
        syncAllHotels();
    }

    public void syncAllHotels() {
        log.info("Starting hotel search index synchronization");
        try {
            searchService.deleteByIdPrefix(HOTEL_ID_PREFIX);
        } catch (Exception e) {
            log.error("Failed to clear existing hotel documents from search index", e);
        }

        List<Hotel> hotels;
        try {
            hotels = hotelRepository.findAll();
        } catch (Exception e) {
            log.error("Failed to load hotels for search index synchronization", e);
            return;
        }

        int indexed = 0;
        int failed = 0;
        for (Hotel hotel : hotels) {
            try {
                searchService.indexDocument(toIndexRequest(toSearchDocument(hotel)));
                indexed++;
            } catch (Exception e) {
                failed++;
                log.error("Failed to index hotel {} in search engine", hotel.getId(), e);
            }
        }
        log.info("Hotel search index synchronization completed: {} indexed, {} failed", indexed, failed);
    }

    public void indexHotel(Hotel hotel) {
        try {
            searchService.indexDocument(toIndexRequest(toSearchDocument(hotel)));
            log.debug("Hotel {} indexed in search engine", hotel.getId());
        } catch (Exception e) {
            log.error("Failed to index hotel {} in search engine", hotel.getId(), e);
        }
    }

    public void removeHotel(Long hotelId) {
        try {
            searchService.deleteDocument(HOTEL_ID_PREFIX + hotelId);
            log.debug("Hotel {} removed from search engine", hotelId);
        } catch (Exception e) {
            log.error("Failed to remove hotel {} from search engine", hotelId, e);
        }
    }

    private IndexDocumentRequest toIndexRequest(HotelSearchDocument doc) {
        Map<String, String> fields = new HashMap<>();
        putIfNotNull(fields, "address", doc.getAddress());
        putIfNotNull(fields, "city", doc.getCity());
        putIfNotNull(fields, "country", doc.getCountry());
        putIfNotNull(fields, "amenities", doc.getAmenities());
        putIfNotNull(fields, "starRating", doc.getStarRating() != null ? String.valueOf(doc.getStarRating()) : null);
        putIfNotNull(fields, "rating", doc.getRating() != null ? String.valueOf(doc.getRating()) : null);
        putIfNotNull(fields, "isActive", doc.getIsActive() != null ? String.valueOf(doc.getIsActive()) : null);

        return IndexDocumentRequest.builder()
                .id(HOTEL_ID_PREFIX + doc.getId())
                .title(doc.getName())
                .content(doc.getDescription())
                .fields(fields)
                .build();
    }

    private HotelSearchDocument toSearchDocument(Hotel hotel) {
        return HotelSearchDocument.builder()
                .id(hotel.getId())
                .name(hotel.getName())
                .address(hotel.getAddress())
                .city(hotel.getCity())
                .country(hotel.getCountry())
                .description(hotel.getDescription())
                .amenities(hotel.getAmenities())
                .starRating(hotel.getStarRating())
                .rating(hotel.getRating())
                .isActive(hotel.getIsActive())
                .build();
    }

    private void putIfNotNull(Map<String, String> map, String key, String value) {
        if (value != null && !value.isBlank()) {
            map.put(key, value);
        }
    }
}
