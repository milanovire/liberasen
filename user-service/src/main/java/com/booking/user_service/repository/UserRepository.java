package com.booking.user_service.repository;

import com.booking.user_service.entity.Role;
import com.booking.user_service.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface UserRepository extends JpaRepository<User, Long> {
    
    Optional<User> findByEmail(String email);
    
    boolean existsByEmail(String email);
    
    List<User> findByRole(Role role);
    
    @Query("SELECT u FROM User u WHERE u.travelAgentId = :travelAgentId")
    List<User> findByTravelAgentId(@Param("travelAgentId") Long travelAgentId);
    
    @Query("SELECT COUNT(u) FROM User u WHERE u.role = :role")
    Long countByRole(@Param("role") Role role);
    
    @Query("SELECT u FROM User u WHERE u.enabled = true AND u.role = :role")
    List<User> findActiveUsersByRole(@Param("role") Role role);
}


