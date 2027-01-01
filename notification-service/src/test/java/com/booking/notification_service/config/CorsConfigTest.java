package com.booking.notification_service.config;

import org.junit.jupiter.api.Test;
import org.springframework.web.servlet.config.annotation.CorsRegistry;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;

class CorsConfigTest {

    private final CorsConfig corsConfig = new CorsConfig();

    @Test
    void addCorsMappings_registersApiMapping() {
        CorsRegistry registry = new CorsRegistry();

        assertDoesNotThrow(() -> corsConfig.addCorsMappings(registry));
    }
}
