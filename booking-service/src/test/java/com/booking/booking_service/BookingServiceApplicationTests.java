package com.booking.booking_service;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:bookingdb;DB_CLOSE_DELAY=-1;MODE=PostgreSQL",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "spring.jpa.properties.hibernate.dialect=org.hibernate.dialect.H2Dialect",
        "spring.liquibase.enabled=false",
        "spring.kafka.bootstrap-servers=localhost:9092",
        "spring.kafka.listener.auto-startup=false",
        "spring.data.mongodb.host=localhost",
        "spring.data.mongodb.port=27017",
        "spring.data.mongodb.database=booking_test",
        "spring.data.mongodb.authentication-database=admin",
        "spring.data.mongodb.username=test",
        "spring.data.mongodb.password=test",
        "server.port=0",
        "jwt.secret=" + TestProperties.JWT_SECRET,
        "jwt.access-token-expiration=3600000",
        "jwt.refresh-token-expiration=86400000",
        "search.index.path=./build/test-lucene-index-ctx",
        "booking.hold.duration-minutes=20",
        "booking.hold.max-pending-per-room=1",
        "booking.hold.expiry-check-ms=60000",
})
class BookingServiceApplicationTests {

	@Test
	void contextLoads() {
	}

}
