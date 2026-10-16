package com.booking.order_service.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.client.HttpClientErrorException;

import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Slf4j
public class HotelValidationService {

    @Qualifier("interServiceRestTemplate")
    private final RestTemplate restTemplate;

    @Value("${booking.service.url:http://localhost:8082}")
    private String bookingServiceUrl;

    public boolean validateHotelExists(Long hotelId) {
        try {
            log.info("Validating hotel existence for ID: {}", hotelId);

            String url = bookingServiceUrl + "/api/hotels/public/" + hotelId;
            ResponseEntity<Map> response = restTemplate.getForEntity(url, Map.class);
            
            if (response.getStatusCode().is2xxSuccessful()) {
                log.info("Hotel with ID {} exists and is valid", hotelId);
                return true;
            } else {
                log.warn("Hotel with ID {} not found. Status: {}", hotelId, response.getStatusCode());
                return false;
            }
            
        } catch (HttpClientErrorException.NotFound e) {
            log.warn("Hotel with ID {} not found: {}", hotelId, e.getMessage());
            return false;
        } catch (Exception e) {
            log.error("Error validating hotel with ID {}: {}", hotelId, e.getMessage());
            throw new RuntimeException("Failed to validate hotel: " + e.getMessage());
        }
    }

    public boolean validateRoomExists(Long hotelId, Long roomId) {
        try {
            log.info("Validating room existence for hotel ID: {} and room ID: {}", hotelId, roomId);

            String url = bookingServiceUrl + "/api/hotels/public/" + hotelId + "/rooms";
            ResponseEntity<List> response = restTemplate.getForEntity(url, List.class);
            
            if (response.getStatusCode().is2xxSuccessful() && response.getBody() != null) {
                List<Map<String, Object>> rooms = response.getBody();
                boolean roomExists = rooms.stream()
                    .anyMatch(room -> roomId.equals(((Number) room.get("id")).longValue()));
                
                if (roomExists) {
                    log.info("Room with ID {} exists in hotel {}", roomId, hotelId);
                    return true;
                } else {
                    log.warn("Room with ID {} not found in hotel {}", roomId, hotelId);
                    return false;
                }
            } else {
                log.warn("Room with ID {} not found in hotel {}. Status: {}", roomId, hotelId, response.getStatusCode());
                return false;
            }
            
        } catch (HttpClientErrorException.NotFound e) {
            log.warn("Room with ID {} not found in hotel {}: {}", roomId, hotelId, e.getMessage());
            return false;
        } catch (Exception e) {
            log.error("Error validating room with ID {} in hotel {}: {}", roomId, hotelId, e.getMessage());
            throw new RuntimeException("Failed to validate room: " + e.getMessage());
        }
    }

    public boolean validateRoomAvailability(Long hotelId, Long roomId, java.time.LocalDateTime checkInDate, java.time.LocalDateTime checkOutDate) {
        log.info("Validating room availability for hotel ID: {}, room ID: {}, check-in: {}, check-out: {}", 
                hotelId, roomId, checkInDate, checkOutDate);

        log.warn("Room availability check temporarily disabled - assuming room is available");
        return true;
    }
}

















