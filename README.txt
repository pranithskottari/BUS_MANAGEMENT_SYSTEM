WAYGO - BUS TRAVEL BOOKING MANAGEMENT SYSTEM
=============================================

REQUIREMENTS
- Java 17 or later (Java 21 is also supported)
- MySQL Server
- Eclipse / Spring Tool Suite (STS) with Maven support

DATABASE SETUP
1. Start MySQL.
2. Run this SQL:
   CREATE DATABASE bus_booking_db;
3. Open src/main/resources/application.properties.
4. The default password is root. If your MySQL root password is different,
   edit spring.datasource.password or set environment variable DB_PASSWORD.

IMPORT INTO STS / ECLIPSE
1. Extract this ZIP file.
2. Open File > Import.
3. Select Maven > Existing Maven Projects.
4. Browse to the extracted WayGo-Bus-Travel-Booking-Management-System folder.
5. Select pom.xml and click Finish.
6. Wait for Maven dependencies to download.
7. Run BusTravelBookingApplication.java as Java Application.

OPEN THE WEBSITE
http://localhost:8080

FEATURES
- Dashboard with booking records and reports.
- Add and edit bookings.
- 50-seat interactive seat map for each bus and travel date.
- Available / selected / booked seat states.
- Prevents the same bus seat from being booked twice for the same date.
- Delete and delete-selected confirmation modal in the center of the screen.
- MySQL persistence through Spring Data JPA.

SAMPLE BUS ROUTES
KA-19-AB-1234: Moodbidri -> Mangalore, Rs. 60
KA-19-CD-2345: Moodbidri -> Udupi, Rs. 80
KA-20-EF-3456: Karkala -> Hebri, Rs. 35
KA-19-GH-4567: Bangalore -> Mangalore, Rs. 500

NOTES
- The sample buses and fares are configured in add-booking.html.
- If you change a bus number or fare there, update the relevant card attributes.
- Seat availability is loaded from the backend and stored in MySQL.
- Bootstrap and Google Fonts are loaded from CDN, so an internet connection is
  needed for those external styles.
