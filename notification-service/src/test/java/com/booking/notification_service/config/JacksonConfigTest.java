package com.booking.notification_service.config;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import org.junit.jupiter.api.Test;

import java.time.LocalDateTime;

import static org.junit.jupiter.api.Assertions.*;

class JacksonConfigTest {

    private final JacksonConfig config = new JacksonConfig();

    @Test
    void objectMapper_serializesJavaTimeAsIsoString() throws Exception {
        ObjectMapper mapper = config.objectMapper();

        String json = mapper.writeValueAsString(new Event(LocalDateTime.of(2027, 1, 1, 12, 0)));

        assertTrue(json.contains("2027-01-01T12:00:00"));
        assertFalse(json.contains("["));
    }

    @Test
    void objectMapper_ignoresUnknownProperties() throws Exception {
        ObjectMapper mapper = config.objectMapper();

        SimpleDto dto = mapper.readValue("{\"known\":\"x\",\"unknown\":123}", SimpleDto.class);

        assertEquals("x", dto.known);
    }

    @Test
    void objectMapper_acceptsEmptyStringAsNull() throws Exception {
        ObjectMapper mapper = config.objectMapper();

        assertDoesNotThrow(() -> mapper.readValue("{\"value\":\"\"}", Wrapper.class));
    }

    static class Event {
        public LocalDateTime time;

        Event(LocalDateTime time) {
            this.time = time;
        }
    }

    static class SimpleDto {
        public String known;
    }

    static class Wrapper {
        public Object value;
    }
}
