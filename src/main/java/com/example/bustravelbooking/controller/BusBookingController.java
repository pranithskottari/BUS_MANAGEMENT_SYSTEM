package com.example.bustravelbooking.controller;

import com.example.bustravelbooking.entity.BusBooking;
import com.example.bustravelbooking.repository.BusBookingRepository;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/v1/bus-bookings")
public class BusBookingController {
    private final BusBookingRepository repository;

    public BusBookingController(BusBookingRepository repository) {
        this.repository = repository;
    }

    @GetMapping
    public List<BusBooking> allBookings() {
        return repository.findAllByOrderByTravelDateAscBookingIdDesc();
    }

    @GetMapping("/{id}")
    public BusBooking getBooking(@PathVariable Long id) {
        return repository.findById(id)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Booking not found"));
    }

    @GetMapping("/seats")
    public Set<Integer> bookedSeats(
            @RequestParam String busNumber,
            @RequestParam LocalDate travelDate,
            @RequestParam(required = false) Long excludeBookingId) {
        return repository.findByBusNumberAndTravelDate(busNumber, travelDate).stream()
            .filter(b -> excludeBookingId == null || !excludeBookingId.equals(b.getBookingId()))
            .map(BusBooking::getSeatNumber)
            .collect(Collectors.toCollection(TreeSet::new));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public BusBooking create(@RequestBody BusBooking booking) {
        validate(booking, null);
        booking.setBookingId(null);
        return repository.save(booking);
    }

    @PutMapping("/{id}")
    public BusBooking update(@PathVariable Long id, @RequestBody BusBooking booking) {
        BusBooking existing = getBooking(id);
        validate(booking, id);
        booking.setBookingId(existing.getBookingId());
        return repository.save(booking);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        if (!repository.existsById(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Booking not found");
        }
        repository.deleteById(id);
    }

    @GetMapping("/reports/route")
    public List<BusBooking> byRoute(@RequestParam String source, @RequestParam String dest) {
        return repository.findBySourceIgnoreCaseAndDestinationIgnoreCase(source, dest);
    }

    @GetMapping("/reports/date")
    public List<BusBooking> byDate(@RequestParam LocalDate travelDate) {
        return repository.findByTravelDate(travelDate);
    }

    @GetMapping("/reports/passenger")
    public List<BusBooking> byPassenger(@RequestParam String passengerName) {
        return repository.findByPassengerNameContainingIgnoreCase(passengerName);
    }

    private void validate(BusBooking booking, Long currentId) {
        if (booking.getPassengerName() == null || booking.getPassengerName().trim().isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Passenger name is required");
        }
        if (!booking.getPassengerName().trim().matches("[\\p{L}\\p{M} .'-]+")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Passenger name must contain letters only");
        }
        if (booking.getBusNumber() == null || booking.getBusNumber().isBlank()
                || booking.getSource() == null || booking.getSource().isBlank()
                || booking.getDestination() == null || booking.getDestination().isBlank()
                || booking.getTravelDate() == null || booking.getSeatNumber() == null
                || booking.getTicketFare() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Please complete all booking fields");
        }
        if (booking.getSource().trim().equalsIgnoreCase(booking.getDestination().trim())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Source and destination must be different");
        }
        if (booking.getSeatNumber() < 1 || booking.getSeatNumber() > 50) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Seat number must be between 1 and 50");
        }
        if (booking.getTravelDate().isBefore(LocalDate.now())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Travel date must be today or a future date");
        }
        if (booking.getTicketFare().signum() <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Fare must be greater than zero");
        }
        if (repository.existsByBusNumberAndTravelDateAndSeatNumberAndBookingIdNot(
                booking.getBusNumber(), booking.getTravelDate(), booking.getSeatNumber(),
                currentId == null ? -1L : currentId)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This seat is already booked for this bus and date");
        }
    }
}
