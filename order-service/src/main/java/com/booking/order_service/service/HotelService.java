package com.booking.order_service.service;

import com.booking.order_service.dto.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpMethod;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;

import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Slf4j
public class HotelService {

    @Qualifier("interServiceRestTemplate")
    private final RestTemplate interServiceRestTemplate;

    @Value("${booking.service.url:http://localhost:8082}")
    private String bookingServiceUrl;

    public List<HotelResponse> getAllHotels() {
        try {
            log.info("Fetching all hotels from booking service");

            String url = bookingServiceUrl + "/api/hotels/public";
            ResponseEntity<List<Map<String, Object>>> response = interServiceRestTemplate.exchange(
                url, 
                HttpMethod.GET, 
                null, 
                new ParameterizedTypeReference<List<Map<String, Object>>>() {}
            );
            
            if (response.getStatusCode().is2xxSuccessful() && response.getBody() != null) {
                return response.getBody().stream()
                    .map(this::mapToHotelResponse)
                    .toList();
            } else {
                log.warn("Failed to fetch hotels. Status: {}", response.getStatusCode());
                return List.of();
            }
            
        } catch (Exception e) {
            log.error("Error fetching hotels: {}", e.getMessage());
            throw new RuntimeException("Failed to fetch hotels: " + e.getMessage());
        }
    }

    public HotelResponse getHotelById(Long hotelId) {
        try {
            log.info("Fetching hotel by ID: {}", hotelId);

            String url = bookingServiceUrl + "/api/hotels/public/" + hotelId;
            ResponseEntity<Map> response = interServiceRestTemplate.getForEntity(url, Map.class);
            
            if (response.getStatusCode().is2xxSuccessful() && response.getBody() != null) {
                return mapToHotelResponse(response.getBody());
            } else {
                log.warn("Hotel not found. Status: {}", response.getStatusCode());
                throw new RuntimeException("Hotel not found");
            }
            
        } catch (Exception e) {
            log.error("Error fetching hotel with ID {}: {}", hotelId, e.getMessage());
            throw new RuntimeException("Failed to fetch hotel: " + e.getMessage());
        }
    }

    public List<RoomResponse> getHotelRooms(Long hotelId) {
        try {
            log.info("Fetching rooms for hotel ID: {}", hotelId);

            String url = bookingServiceUrl + "/api/hotels/public/" + hotelId + "/rooms";
            ResponseEntity<List<Map<String, Object>>> response = interServiceRestTemplate.exchange(
                url, 
                HttpMethod.GET, 
                null, 
                new ParameterizedTypeReference<List<Map<String, Object>>>() {}
            );
            
            if (response.getStatusCode().is2xxSuccessful() && response.getBody() != null) {
                return response.getBody().stream()
                    .map(this::mapToRoomResponse)
                    .toList();
            } else {
                log.warn("Failed to fetch rooms for hotel {}. Status: {}", hotelId, response.getStatusCode());
                return List.of();
            }
            
        } catch (Exception e) {
            log.error("Error fetching rooms for hotel {}: {}", hotelId, e.getMessage());
            throw new RuntimeException("Failed to fetch hotel rooms: " + e.getMessage());
        }
    }

    public RoomResponse getRoomById(Long hotelId, Long roomId) {
        try {
            log.info("Fetching room {} for hotel {}", roomId, hotelId);

            String url = bookingServiceUrl + "/api/hotels/public/" + hotelId + "/rooms";
            ResponseEntity<List<Map<String, Object>>> response = interServiceRestTemplate.exchange(
                url, 
                HttpMethod.GET, 
                null, 
                new ParameterizedTypeReference<List<Map<String, Object>>>() {}
            );
            
            if (response.getStatusCode().is2xxSuccessful() && response.getBody() != null) {
                List<Map<String, Object>> rooms = response.getBody();
                Map<String, Object> targetRoom = rooms.stream()
                    .filter(room -> roomId.equals(((Number) room.get("id")).longValue()))
                    .findFirst()
                    .orElse(null);
                
                if (targetRoom != null) {
                    return mapToRoomResponse(targetRoom);
                } else {
                    log.warn("Room {} not found in hotel {}", roomId, hotelId);
                    throw new RuntimeException("Room not found");
                }
            } else {
                log.warn("Failed to fetch rooms for hotel {}. Status: {}", hotelId, response.getStatusCode());
                throw new RuntimeException("Failed to fetch hotel rooms");
            }
            
        } catch (Exception e) {
            log.error("Error fetching room {} for hotel {}: {}", roomId, hotelId, e.getMessage());
            throw new RuntimeException("Failed to fetch room: " + e.getMessage());
        }
    }

    private HotelResponse mapToHotelResponse(Map hotelData) {
        return HotelResponse.builder()
            .id(getLongValue(hotelData, "id"))
            .name(getStringValue(hotelData, "name"))
            .description(getStringValue(hotelData, "description"))
            .address(getStringValue(hotelData, "address"))
            .city(getStringValue(hotelData, "city"))
            .country(getStringValue(hotelData, "country"))
            .rating(getBigDecimalValue(hotelData, "rating"))
            .imageUrl(getStringValue(hotelData, "imageUrl"))
            .available(getBooleanValue(hotelData, "isActive", getBooleanValue(hotelData, "available", true)))
            .build();
    }

    private RoomResponse mapToRoomResponse(Map roomData) {
        return RoomResponse.builder()
            .id(getLongValue(roomData, "id"))
            .roomNumber(getStringValue(roomData, "roomNumber"))
            .roomType(getStringValue(roomData, "roomType"))
            .description(getStringValue(roomData, "description"))
            .pricePerNight(getBigDecimalValue(roomData, "pricePerNight"))
            .currency(getStringValue(roomData, "currency"))
            .maxOccupancy(getIntValue(roomData, "maxOccupancy"))
            .amenities(getStringValue(roomData, "amenities"))
            .available(getBooleanValue(roomData, "isAvailable", getBooleanValue(roomData, "available", true)))
            .imageUrl(getStringValue(roomData, "imageUrl"))
            .build();
    }

    private Long getLongValue(Map data, String key) {
        Object value = data.get(key);
        if (value instanceof Number) {
            return ((Number) value).longValue();
        }
        return null;
    }

    private String getStringValue(Map data, String key) {
        Object value = data.get(key);
        return value != null ? value.toString() : null;
    }

    private java.math.BigDecimal getBigDecimalValue(Map data, String key) {
        Object value = data.get(key);
        if (value instanceof Number) {
            return java.math.BigDecimal.valueOf(((Number) value).doubleValue());
        }
        return null;
    }

    private Integer getIntValue(Map data, String key) {
        Object value = data.get(key);
        if (value instanceof Number) {
            return ((Number) value).intValue();
        }
        return null;
    }

    private Boolean getBooleanValue(Map data, String key, Boolean defaultValue) {
        Object value = data.get(key);
        if (value instanceof Boolean) {
            return (Boolean) value;
        }
        return defaultValue;
    }

    public HotelResponse createHotel(CreateHotelRequest request) {
        try {
            log.info("Creating hotel: {}", request.getName());
            
            String url = bookingServiceUrl + "/api/hotels";
            
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            
            HttpEntity<CreateHotelRequest> entity = new HttpEntity<>(request, headers);
            ResponseEntity<Map> response = interServiceRestTemplate.postForEntity(url, entity, Map.class);
            
            if (response.getStatusCode().is2xxSuccessful() && response.getBody() != null) {
                log.info("Hotel created successfully: {}", request.getName());
                return mapToHotelResponse(response.getBody());
            } else {
                log.error("Failed to create hotel. Status: {}", response.getStatusCode());
                throw new RuntimeException("Failed to create hotel");
            }
            
        } catch (Exception e) {
            log.error("Error creating hotel: {}", e.getMessage());
            throw new RuntimeException("Failed to create hotel: " + e.getMessage());
        }
    }

    public RoomResponse createRoom(Long hotelId, CreateRoomRequest request) {
        try {
            log.info("Creating room {} for hotel {}", request.getRoomNumber(), hotelId);
            
            String url = bookingServiceUrl + "/api/hotels/" + hotelId + "/rooms";
            
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            
            HttpEntity<CreateRoomRequest> entity = new HttpEntity<>(request, headers);
            ResponseEntity<Map> response = interServiceRestTemplate.postForEntity(url, entity, Map.class);
            
            if (response.getStatusCode().is2xxSuccessful() && response.getBody() != null) {
                log.info("Room created successfully: {} for hotel {}", request.getRoomNumber(), hotelId);
                return mapToRoomResponse(response.getBody());
            } else {
                log.error("Failed to create room. Status: {}", response.getStatusCode());
                throw new RuntimeException("Failed to create room");
            }
            
        } catch (Exception e) {
            log.error("Error creating room for hotel {}: {}", hotelId, e.getMessage());
            throw new RuntimeException("Failed to create room: " + e.getMessage());
        }
    }

    public HotelResponse updateHotel(Long hotelId, CreateHotelRequest request) {
        try {
            log.info("Updating hotel: {}", hotelId);
            
            String url = bookingServiceUrl + "/api/hotels/" + hotelId;
            
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            
            HttpEntity<CreateHotelRequest> entity = new HttpEntity<>(request, headers);
            ResponseEntity<Map> response = interServiceRestTemplate.exchange(
                url, HttpMethod.PUT, entity, Map.class);
            
            if (response.getStatusCode().is2xxSuccessful() && response.getBody() != null) {
                log.info("Hotel updated successfully: {}", hotelId);
                return mapToHotelResponse(response.getBody());
            } else {
                log.error("Failed to update hotel. Status: {}", response.getStatusCode());
                throw new RuntimeException("Failed to update hotel");
            }
            
        } catch (Exception e) {
            log.error("Error updating hotel {}: {}", hotelId, e.getMessage());
            throw new RuntimeException("Failed to update hotel: " + e.getMessage());
        }
    }

    public RoomResponse updateRoom(Long hotelId, Long roomId, CreateRoomRequest request) {
        try {
            log.info("Updating room {} for hotel {}", roomId, hotelId);
            
            String url = bookingServiceUrl + "/api/hotels/" + hotelId + "/rooms/" + roomId;
            
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            
            HttpEntity<CreateRoomRequest> entity = new HttpEntity<>(request, headers);
            ResponseEntity<Map> response = interServiceRestTemplate.exchange(
                url, HttpMethod.PUT, entity, Map.class);
            
            if (response.getStatusCode().is2xxSuccessful() && response.getBody() != null) {
                log.info("Room updated successfully: {} for hotel {}", roomId, hotelId);
                return mapToRoomResponse(response.getBody());
            } else {
                log.error("Failed to update room. Status: {}", response.getStatusCode());
                throw new RuntimeException("Failed to update room");
            }
            
        } catch (Exception e) {
            log.error("Error updating room {} for hotel {}: {}", roomId, hotelId, e.getMessage());
            throw new RuntimeException("Failed to update room: " + e.getMessage());
        }
    }

    public void deleteHotel(Long hotelId) {
        try {
            log.info("Deleting hotel: {}", hotelId);
            
            String url = bookingServiceUrl + "/api/hotels/" + hotelId;
            interServiceRestTemplate.delete(url);
            
            log.info("Hotel deleted successfully: {}", hotelId);
            
        } catch (Exception e) {
            log.error("Error deleting hotel {}: {}", hotelId, e.getMessage());
            throw new RuntimeException("Failed to delete hotel: " + e.getMessage());
        }
    }

    public void deleteRoom(Long hotelId, Long roomId) {
        try {
            log.info("Deleting room {} for hotel {}", roomId, hotelId);
            
            String url = bookingServiceUrl + "/api/hotels/" + hotelId + "/rooms/" + roomId;
            interServiceRestTemplate.delete(url);
            
            log.info("Room deleted successfully: {} for hotel {}", roomId, hotelId);
            
        } catch (Exception e) {
            log.error("Error deleting room {} for hotel {}: {}", roomId, hotelId, e.getMessage());
            throw new RuntimeException("Failed to delete room: " + e.getMessage());
        }
    }
}

