package com.example.bustravelbooking.repository;

import com.example.bustravelbooking.entity.BusBooking;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;

public interface BusBookingRepository extends JpaRepository<BusBooking, Long> {
    List<BusBooking> findAllByOrderByTravelDateAscBookingIdDesc();
    List<BusBooking> findByBusNumberAndTravelDate(String busNumber, LocalDate travelDate);
    boolean existsByBusNumberAndTravelDateAndSeatNumberAndBookingIdNot(
        String busNumber, LocalDate travelDate, Integer seatNumber, Long bookingId);
    List<BusBooking> findBySourceIgnoreCaseAndDestinationIgnoreCase(String source, String destination);
    List<BusBooking> findByTravelDate(LocalDate travelDate);
    List<BusBooking> findByPassengerNameContainingIgnoreCase(String passengerName);
}
