package com.booking.user_service.service;

import com.booking.user_service.entity.AuditLog;
import com.booking.user_service.entity.User;
import com.booking.user_service.repository.AuditLogRepository;
import com.booking.user_service.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
@Slf4j
public class AuditService {

    private final AuditLogRepository auditLogRepository;
    private final UserRepository userRepository;

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void record(User actor, String action, String targetType, Object targetId, String details) {
        try {
            auditLogRepository.save(AuditLog.builder()
                    .actorId(actor != null ? actor.getId() : null)
                    .actorEmail(actor != null ? actor.getEmail() : null)
                    .actorRole(actor != null && actor.getRole() != null ? actor.getRole().name() : null)
                    .action(action)
                    .targetType(targetType)
                    .targetId(targetId != null ? String.valueOf(targetId) : null)
                    .details(details)
                    .createdAt(LocalDateTime.now())
                    .build());
        } catch (Exception e) {
            log.warn("Failed to write audit log for action {}: {}", action, e.getMessage());
        }
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void recordByActorId(Long actorId, String action, String targetType, Object targetId, String details) {
        User actor = actorId != null
                ? userRepository.findById(actorId).orElse(null)
                : null;
        record(actor, action, targetType, targetId, details);
    }

    @Transactional(readOnly = true)
    public Page<AuditLog> search(String action, String actorEmail, Pageable pageable) {
        boolean hasAction = action != null && !action.isBlank();
        boolean hasEmail = actorEmail != null && !actorEmail.isBlank();
        if (hasAction && hasEmail) {
            return auditLogRepository.findByActionAndActorEmailContainingIgnoreCaseOrderByCreatedAtDesc(
                    action, actorEmail, pageable);
        }
        if (hasAction) {
            return auditLogRepository.findByActionOrderByCreatedAtDesc(action, pageable);
        }
        if (hasEmail) {
            return auditLogRepository.findByActorEmailContainingIgnoreCaseOrderByCreatedAtDesc(actorEmail, pageable);
        }
        return auditLogRepository.findAllByOrderByCreatedAtDesc(pageable);
    }
}
