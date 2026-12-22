package com.booking.booking_service.repository;

import com.booking.booking_service.entity.Booking;
import com.booking.booking_service.entity.BookingStatus;
import com.booking.booking_service.entity.BookingType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface BookingRepository extends JpaRepository<Booking, Long> {
    
    List<Booking> findByUserId(Long userId);
    
    List<Booking> findByTravelAgentId(Long travelAgentId);
    
    List<Booking> findByStatus(BookingStatus status);
    
    List<Booking> findByBookingType(BookingType bookingType);
    
    @Query("SELECT b FROM Booking b WHERE b.userId = :userId AND b.status = :status")
    List<Booking> findByUserIdAndStatus(@Param("userId") Long userId, @Param("status") BookingStatus status);
    
    @Query("SELECT b FROM Booking b WHERE b.travelAgentId = :travelAgentId AND b.status = :status")
    List<Booking> findByTravelAgentIdAndStatus(@Param("travelAgentId") Long travelAgentId, @Param("status") BookingStatus status);
    
    @Query("SELECT COUNT(b) FROM Booking b WHERE b.status = :status")
    Long countByStatus(@Param("status") BookingStatus status);
    
    @Query("SELECT COUNT(b) FROM Booking b WHERE b.bookingType = :bookingType AND b.status = :status")
    Long countByBookingTypeAndStatus(@Param("bookingType") BookingType bookingType, @Param("status") BookingStatus status);
    
    @Query("SELECT b FROM Booking b WHERE b.checkInDate BETWEEN :startDate AND :endDate")
    List<Booking> findBookingsByCheckInDateRange(@Param("startDate") LocalDateTime startDate, @Param("endDate") LocalDateTime endDate);
    
    @Query("SELECT b FROM Booking b WHERE b.departureDate BETWEEN :startDate AND :endDate")
    List<Booking> findBookingsByDepartureDateRange(@Param("startDate") LocalDateTime startDate, @Param("endDate") LocalDateTime endDate);
    
    @Query("SELECT b FROM Booking b WHERE b.hotelName = :hotelName AND b.roomNumber = :roomNumber AND b.checkInDate <= :checkOutDate AND b.checkOutDate >= :checkInDate AND b.status IN ('PAID', 'CONFIRMED', 'COMPLETED')")
    List<Booking> findConflictingHotelBookings(@Param("hotelName") String hotelName,
                                             @Param("roomNumber") String roomNumber,
                                             @Param("checkInDate") LocalDateTime checkInDate,
                                             @Param("checkOutDate") LocalDateTime checkOutDate);

    @Query("SELECT COUNT(b) FROM Booking b WHERE b.hotelName = :hotelName AND b.roomNumber = :roomNumber AND b.status = 'RESERVED' AND b.holdExpiresAt > :now AND b.userId <> :userId")
    Long countActiveHotelHolds(@Param("hotelName") String hotelName,
                             @Param("roomNumber") String roomNumber,
                             @Param("now") LocalDateTime now,
                             @Param("userId") Long userId);

    @Query("SELECT b FROM Booking b WHERE b.hotelName = :hotelName AND b.roomNumber = :roomNumber AND b.status = 'RESERVED' AND b.holdExpiresAt > :now")
    List<Booking> findActiveHotelHoldsByRoom(@Param("hotelName") String hotelName,
                                            @Param("roomNumber") String roomNumber,
                                            @Param("now") LocalDateTime now);

    @Query("SELECT b FROM Booking b WHERE b.hotelName = :hotelName AND b.status = 'RESERVED' AND b.holdExpiresAt > :now")
    List<Booking> findActiveHotelHoldsByHotel(@Param("hotelName") String hotelName,
                                            @Param("now") LocalDateTime now);

    @Query("SELECT b FROM Booking b WHERE b.status = 'RESERVED' AND b.holdExpiresAt IS NOT NULL AND b.holdExpiresAt < :now")
    List<Booking> findExpiredHolds(@Param("now") LocalDateTime now);
    
    @Query("SELECT b FROM Booking b WHERE b.flightNumber = :flightNumber AND b.departureDate = :departureDate AND b.status NOT IN ('CANCELLED')")
    List<Booking> findConflictingFlightBookings(@Param("flightNumber") String flightNumber, 
                                              @Param("departureDate") LocalDateTime departureDate);
    
    @Query("SELECT COUNT(b) FROM Booking b WHERE (b.hotelId = :hotelId OR b.hotelName = :hotelName) AND b.status <> 'CANCELLED'")
    Long countActiveBookingsForHotel(@Param("hotelId") Long hotelId, @Param("hotelName") String hotelName);

    @Query("SELECT COUNT(b) FROM Booking b WHERE b.hotelName = :hotelName AND b.roomNumber = :roomNumber AND b.status <> 'CANCELLED'")
    Long countActiveBookingsForRoom(@Param("hotelName") String hotelName, @Param("roomNumber") String roomNumber);

    Optional<Booking> findByUserIdAndId(Long userId, Long id);
    
    Optional<Booking> findByTravelAgentIdAndId(Long travelAgentId, Long id);
}


