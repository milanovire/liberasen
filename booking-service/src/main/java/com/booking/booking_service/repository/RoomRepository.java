package com.booking.booking_service.repository;

import com.booking.booking_service.entity.Room;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

@Repository
public interface RoomRepository extends JpaRepository<Room, Long> {
    
    List<Room> findByHotelId(Long hotelId);
    
    List<Room> findByHotelIdAndIsAvailableTrue(Long hotelId);
    
    List<Room> findByRoomType(String roomType);
    
    @Query("SELECT r FROM Room r WHERE r.hotel.id = :hotelId AND r.isAvailable = true AND r.maxOccupancy >= :occupancy")
    List<Room> findAvailableRoomsByHotelAndOccupancy(@Param("hotelId") Long hotelId, @Param("occupancy") Integer occupancy);
    
    @Query("SELECT r FROM Room r WHERE r.hotel.id = :hotelId AND r.isAvailable = true AND r.pricePerNight <= :maxPrice")
    List<Room> findAvailableRoomsByHotelAndMaxPrice(@Param("hotelId") Long hotelId, @Param("maxPrice") BigDecimal maxPrice);
    
    @Query("SELECT r FROM Room r WHERE r.hotel.id = :hotelId AND r.isAvailable = true AND r.roomType = :roomType")
    List<Room> findAvailableRoomsByHotelAndType(@Param("hotelId") Long hotelId, @Param("roomType") String roomType);
    
    Optional<Room> findByHotelIdAndRoomNumber(Long hotelId, String roomNumber);
    
    @Query("SELECT r FROM Room r WHERE r.hotel.id = :hotelId AND r.roomNumber = :roomNumber AND r.isAvailable = true")
    Optional<Room> findAvailableRoomByHotelAndRoomNumber(@Param("hotelId") Long hotelId, @Param("roomNumber") String roomNumber);
}


