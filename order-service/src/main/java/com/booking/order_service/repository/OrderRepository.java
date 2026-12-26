package com.booking.order_service.repository;

import com.booking.order_service.entity.Order;
import com.booking.order_service.entity.PaymentStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface OrderRepository extends JpaRepository<Order, Long> {
    
    Optional<Order> findByBookingId(Long bookingId);
    
    List<Order> findByUserId(Long userId);

    List<Order> findByTravelAgentId(Long travelAgentId);
    
    List<Order> findByPaymentStatus(PaymentStatus paymentStatus);
    
    @Query("SELECT o FROM Order o WHERE o.userId = :userId AND o.paymentStatus = :paymentStatus")
    List<Order> findByUserIdAndPaymentStatus(@Param("userId") Long userId, @Param("paymentStatus") PaymentStatus paymentStatus);
    
    @Query("SELECT o FROM Order o WHERE o.paymentStatus = :paymentStatus")
    List<Order> findPaidOrders(@Param("paymentStatus") PaymentStatus paymentStatus);
    
    @Query("SELECT o FROM Order o WHERE o.paymentStatus IN ('PENDING', 'PROCESSING')")
    List<Order> findPendingOrders();
    
    @Query("SELECT o FROM Order o WHERE o.transactionId = :transactionId")
    Optional<Order> findByTransactionId(@Param("transactionId") String transactionId);
    
    @Query("SELECT o FROM Order o WHERE o.paymentReference = :paymentReference")
    Optional<Order> findByPaymentReference(@Param("paymentReference") String paymentReference);
    
    @Query("SELECT COUNT(o) FROM Order o WHERE o.paymentStatus = :paymentStatus")
    Long countByPaymentStatus(@Param("paymentStatus") PaymentStatus paymentStatus);
    
    @Query("SELECT COUNT(o) FROM Order o WHERE o.userId = :userId AND o.paymentStatus = :paymentStatus")
    Long countByUserIdAndPaymentStatus(@Param("userId") Long userId, @Param("paymentStatus") PaymentStatus paymentStatus);
    
    @Query("SELECT o FROM Order o WHERE o.createdAt BETWEEN :startDate AND :endDate")
    List<Order> findOrdersByDateRange(@Param("startDate") LocalDateTime startDate, @Param("endDate") LocalDateTime endDate);
    
    @Query("SELECT o FROM Order o WHERE o.userId = :userId AND o.paymentStatus = 'COMPLETED'")
    List<Order> findCompletedOrdersByUserId(@Param("userId") Long userId);
}


