package com.booking.booking_service.repository;

import com.booking.booking_service.entity.Hotel;
import com.booking.booking_service.entity.HotelStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface HotelRepository extends JpaRepository<Hotel, Long> {
    
    List<Hotel> findByIsActiveTrue();

    Page<Hotel> findByIsActiveTrue(Pageable pageable);
    
    List<Hotel> findByCityAndIsActiveTrue(String city);
    
    List<Hotel> findByCountryAndIsActiveTrue(String country);
    
    @Query("SELECT h FROM Hotel h WHERE h.isActive = true AND (h.city = :city OR h.country = :country)")
    List<Hotel> findByCityOrCountryAndIsActiveTrue(@Param("city") String city, @Param("country") String country);
    
    @Query("SELECT h FROM Hotel h WHERE h.isActive = true AND h.name LIKE %:name%")
    List<Hotel> findByNameContainingAndIsActiveTrue(@Param("name") String name);
    
    @Query("SELECT h FROM Hotel h WHERE h.isActive = true AND h.starRating >= :minStars")
    List<Hotel> findByStarRatingGreaterThanEqualAndIsActiveTrue(@Param("minStars") Integer minStars);
    
    @Query("SELECT h FROM Hotel h WHERE h.isActive = true AND h.rating >= :minRating")
    List<Hotel> findByRatingGreaterThanEqualAndIsActiveTrue(@Param("minRating") Double minRating);
    
    @Query("SELECT h.country, h.city, AVG(h.rating) as avgRating, COUNT(h) as hotelCount " +
           "FROM Hotel h WHERE h.isActive = true AND h.rating IS NOT NULL " +
           "GROUP BY h.country, h.city " +
           "ORDER BY avgRating DESC, hotelCount DESC")
    List<Object[]> findPopularCountries();
    
    Optional<Hotel> findByIdAndIsActiveTrue(Long id);

    List<Hotel> findByManagerId(Long managerId);

    Page<Hotel> findByManagerId(Long managerId, Pageable pageable);

    List<Hotel> findByStatus(HotelStatus status);
}


