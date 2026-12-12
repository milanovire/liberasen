package com.booking.user_service.repository;

import com.booking.user_service.entity.AuditLog;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface AuditLogRepository extends JpaRepository<AuditLog, Long> {

    Page<AuditLog> findAllByOrderByCreatedAtDesc(Pageable pageable);

    Page<AuditLog> findByActionOrderByCreatedAtDesc(String action, Pageable pageable);

    Page<AuditLog> findByActorEmailContainingIgnoreCaseOrderByCreatedAtDesc(String actorEmail, Pageable pageable);

    Page<AuditLog> findByActionAndActorEmailContainingIgnoreCaseOrderByCreatedAtDesc(String action, String actorEmail, Pageable pageable);
}
