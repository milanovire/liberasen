package com.booking.notification_service.repository;

import com.booking.notification_service.entity.Notification;
import org.springframework.data.repository.CrudRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface NotificationRepository extends CrudRepository<Notification, String> {
    
    List<Notification> findByUserId(Long userId);
    
    List<Notification> findByStatus(com.booking.notification_service.entity.NotificationStatus status);
    
    List<Notification> findByType(String type);
    
    List<Notification> findByUserIdAndStatus(Long userId, String status);

    List<Notification> findByUserIdAndRead(Long userId, Boolean read);
}


