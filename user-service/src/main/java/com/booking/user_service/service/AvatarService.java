package com.booking.user_service.service;

import com.booking.user_service.entity.User;
import com.booking.user_service.repository.UserRepository;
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
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.InputStream;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class AvatarService {

    private static final long MAX_AVATAR_SIZE = 2 * 1024 * 1024; 
    private static final Map<String, String> CONTENT_TYPES = Map.of(
            "image/jpeg", "jpg",
            "image/png", "png",
            "image/webp", "webp",
            "image/gif", "gif"
    );

    private final MinioClient minioClient;
    private final UserRepository userRepository;

    @Value("${minio.bucket}")
    private String bucket;

    @Transactional
    public void uploadAvatar(Long userId, MultipartFile file) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        String contentType = file.getContentType();
        String extension = contentType != null ? CONTENT_TYPES.get(contentType.toLowerCase()) : null;
        if (extension == null) {
            throw new IllegalArgumentException("Avatar must be a JPG, PNG, WEBP or GIF image");
        }
        if (file.isEmpty() || file.getSize() > MAX_AVATAR_SIZE) {
            throw new IllegalArgumentException("Avatar must be an image up to 2 MB");
        }

        String objectKey = "avatars/" + userId + "/" + UUID.randomUUID() + "." + extension;
        try (InputStream in = file.getInputStream()) {
            minioClient.putObject(PutObjectArgs.builder()
                    .bucket(bucket)
                    .object(objectKey)
                    .stream(in, file.getSize(), -1)
                    .contentType(contentType)
                    .build());
        } catch (Exception e) {
            log.error("Failed to upload avatar for user {}", userId, e);
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Failed to store avatar");
        }

        deleteOldObject(user.getAvatarKey());
        user.setAvatarKey(objectKey);
        userRepository.save(user);
        log.info("Avatar uploaded for user {}: {}", userId, objectKey);
    }

    @Transactional
    public void deleteAvatar(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        deleteOldObject(user.getAvatarKey());
        user.setAvatarKey(null);
        userRepository.save(user);
        log.info("Avatar removed for user {}", userId);
    }

    public ResponseEntity<InputStreamResource> getAvatar(Long userId) {
        User user = userRepository.findById(userId).orElse(null);
        if (user == null || user.getAvatarKey() == null) {
            return ResponseEntity.notFound().build();
        }

        String key = user.getAvatarKey();
        String contentType = contentTypeForKey(key);
        try {
            InputStream stream = minioClient.getObject(GetObjectArgs.builder()
                    .bucket(bucket)
                    .object(key)
                    .build());
            return ResponseEntity.ok()
                    .contentType(MediaType.parseMediaType(contentType))
                    .cacheControl(org.springframework.http.CacheControl.maxAge(java.time.Duration.ofDays(1)))
                    .body(new InputStreamResource(stream));
        } catch (ErrorResponseException e) {
            return ResponseEntity.notFound().build();
        } catch (Exception e) {
            log.error("Failed to read avatar {} for user {}", key, userId, e);
            return ResponseEntity.status(HttpStatus.BAD_GATEWAY).build();
        }
    }

    private void deleteOldObject(String key) {
        if (key == null) return;
        try {
            minioClient.removeObject(RemoveObjectArgs.builder().bucket(bucket).object(key).build());
        } catch (Exception e) {
            log.warn("Failed to delete old avatar object {}: {}", key, e.getMessage());
        }
    }

    private String contentTypeForKey(String key) {
        if (key.endsWith(".png")) return "image/png";
        if (key.endsWith(".webp")) return "image/webp";
        if (key.endsWith(".gif")) return "image/gif";
        return "image/jpeg";
    }
}
