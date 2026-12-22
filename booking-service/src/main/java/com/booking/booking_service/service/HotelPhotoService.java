package com.booking.booking_service.service;

import com.booking.booking_service.dto.HotelPhotoResponse;
import com.booking.booking_service.entity.Hotel;
import com.booking.booking_service.repository.HotelRepository;
import io.minio.GetObjectArgs;
import io.minio.MinioClient;
import io.minio.PutObjectArgs;
import io.minio.RemoveObjectArgs;
import io.minio.errors.ErrorResponseException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.InputStreamResource;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.InputStream;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class HotelPhotoService {

    private static final long MAX_PHOTO_SIZE = 5 * 1024 * 1024;
    private static final Map<String, String> CONTENT_TYPES = Map.of(
            "image/jpeg", "jpg",
            "image/png", "png",
            "image/webp", "webp"
    );
    private static final String PUBLIC_PREFIX = "/api/hotels/public/";

    private final MinioClient minioClient;
    private final HotelRepository hotelRepository;

    @Value("${minio.bucket}")
    private String bucket;

    public HotelPhotoResponse uploadPhoto(Long hotelId, MultipartFile file, Long userId, String userRole) {
        Hotel hotel = hotelRepository.findById(hotelId)
                .orElseThrow(() -> new IllegalArgumentException("Hotel not found"));
        assertHotelAccess(hotel, userId, userRole);

        String contentType = file.getContentType();
        String extension = contentType != null ? CONTENT_TYPES.get(contentType.toLowerCase()) : null;
        if (extension == null) {
            throw new IllegalArgumentException("Photo must be a JPG, PNG or WEBP image");
        }
        if (file.isEmpty() || file.getSize() > MAX_PHOTO_SIZE) {
            throw new IllegalArgumentException("Photo must be an image up to 5 MB");
        }

        String fileName = UUID.randomUUID() + "." + extension;
        String objectKey = objectKey(hotelId, fileName);
        try (InputStream in = file.getInputStream()) {
            minioClient.putObject(PutObjectArgs.builder()
                    .bucket(bucket)
                    .object(objectKey)
                    .stream(in, file.getSize(), -1)
                    .contentType(contentType)
                    .build());
        } catch (Exception e) {
            log.error("Failed to upload hotel photo for hotel {}", hotelId, e);
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Failed to store hotel photo");
        }

        return HotelPhotoResponse.builder()
                .key(objectKey)
                .url(publicUrl(hotelId, fileName))
                .build();
    }

    public ResponseEntity<InputStreamResource> getPhoto(Long hotelId, String fileName) {
        String safeFileName = sanitizeFileName(fileName);
        String objectKey = objectKey(hotelId, safeFileName);
        try {
            InputStream stream = minioClient.getObject(GetObjectArgs.builder()
                    .bucket(bucket)
                    .object(objectKey)
                    .build());
            return ResponseEntity.ok()
                    .contentType(MediaType.parseMediaType(contentTypeForKey(safeFileName)))
                    .cacheControl(org.springframework.http.CacheControl.maxAge(java.time.Duration.ofDays(1)))
                    .body(new InputStreamResource(stream));
        } catch (ErrorResponseException e) {
            return ResponseEntity.notFound().build();
        } catch (Exception e) {
            log.error("Failed to read hotel photo {}", objectKey, e);
            return ResponseEntity.status(HttpStatus.BAD_GATEWAY).build();
        }
    }

    public void deletePhoto(Long hotelId, String photoUrl, Long userId, String userRole) {
        Hotel hotel = hotelRepository.findById(hotelId)
                .orElseThrow(() -> new IllegalArgumentException("Hotel not found"));
        assertHotelAccess(hotel, userId, userRole);

        String prefix = publicUrlPrefix(hotelId);
        if (photoUrl == null || !photoUrl.startsWith(prefix)) {
            throw new IllegalArgumentException("Photo URL does not belong to this hotel");
        }
        String fileName = sanitizeFileName(photoUrl.substring(prefix.length()));
        try {
            minioClient.removeObject(RemoveObjectArgs.builder()
                    .bucket(bucket)
                    .object(objectKey(hotelId, fileName))
                    .build());
        } catch (Exception e) {
            log.error("Failed to delete hotel photo {}", fileName, e);
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Failed to delete hotel photo");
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

    private String objectKey(Long hotelId, String fileName) {
        return "hotel-photos/" + hotelId + "/" + fileName;
    }

    private String publicUrl(Long hotelId, String fileName) {
        return publicUrlPrefix(hotelId) + fileName;
    }

    private String publicUrlPrefix(Long hotelId) {
        return PUBLIC_PREFIX + hotelId + "/photos/";
    }

    private String sanitizeFileName(String fileName) {
        if (fileName == null || fileName.isBlank() || fileName.contains("/") || fileName.contains("\\")) {
            throw new IllegalArgumentException("Invalid photo file name");
        }
        return fileName;
    }

    private String contentTypeForKey(String key) {
        if (key.endsWith(".png")) return "image/png";
        if (key.endsWith(".webp")) return "image/webp";
        return "image/jpeg";
    }
}
