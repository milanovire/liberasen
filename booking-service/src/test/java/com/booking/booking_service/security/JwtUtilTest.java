package com.booking.booking_service.security;

import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Date;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class JwtUtilTest {

    private static final String SECRET =
            "test-secret-key-for-booking-service-unit-and-integration-tests-0123456789abcdef";

    private JwtUtil jwtUtil;
    private SecretKey key;

    @BeforeEach
    void setUp() {
        jwtUtil = new JwtUtil();
        ReflectionTestUtils.setField(jwtUtil, "secret", SECRET);
        ReflectionTestUtils.setField(jwtUtil, "accessTokenExpiration", 3600000L);
        ReflectionTestUtils.setField(jwtUtil, "refreshTokenExpiration", 86400000L);
        key = Keys.hmacShaKeyFor(SECRET.getBytes(StandardCharsets.UTF_8));
    }

    private String token(String type, Long userId, String role, Long travelAgentId, long ttlMs) {
        var builder = Jwts.builder()
                .subject("user@example.com")
                .claim("userId", userId)
                .claim("role", role)
                .claim("tokenType", type)
                .issuedAt(new Date())
                .expiration(new Date(System.currentTimeMillis() + ttlMs))
                .signWith(key);
        if (travelAgentId != null) {
            builder.claim("travelAgentId", travelAgentId);
        }
        return builder.compact();
    }

    @Test
    void extractsClaimsFromAccessToken() {
        String token = token("ACCESS", 42L, "USER", null, 3600000);

        assertThat(jwtUtil.extractUsername(token)).isEqualTo("user@example.com");
        assertThat(jwtUtil.extractUserId(token)).isEqualTo(42L);
        assertThat(jwtUtil.extractRole(token)).isEqualTo("USER");
        assertThat(jwtUtil.extractTokenType(token)).isEqualTo("ACCESS");
        assertThat(jwtUtil.isAccessToken(token)).isTrue();
        assertThat(jwtUtil.isRefreshToken(token)).isFalse();
        assertThat(jwtUtil.extractTravelAgentId(token)).isNull();
        assertThat(jwtUtil.isTokenValid(token)).isTrue();
        assertThat(jwtUtil.extractExpiration(token)).isAfter(new Date());
    }

    @Test
    void extractsTravelAgentId() {
        String token = token("ACCESS", 42L, "TRAVEL_AGENT", 99L, 3600000);
        assertThat(jwtUtil.extractTravelAgentId(token)).isEqualTo(99L);
        assertThat(jwtUtil.extractRole(token)).isEqualTo("TRAVEL_AGENT");
    }

    @Test
    void detectsRefreshToken() {
        String token = token("REFRESH", 42L, "USER", null, 86400000);
        assertThat(jwtUtil.isRefreshToken(token)).isTrue();
        assertThat(jwtUtil.isAccessToken(token)).isFalse();
    }

    @Test
    void rejectsInvalidToken() {
        assertThat(jwtUtil.isTokenValid("not-a-jwt")).isFalse();
    }

    @Test
    void rejectsTokenSignedWithDifferentKey() {
        SecretKey otherKey = Keys.hmacShaKeyFor(
                "another-secret-key-that-is-long-enough-for-hs256-signing-0123456789".getBytes(StandardCharsets.UTF_8));
        String foreign = Jwts.builder()
                .subject("x")
                .claim("userId", 1L)
                .claim("role", "USER")
                .claim("tokenType", "ACCESS")
                .issuedAt(new Date())
                .expiration(new Date(System.currentTimeMillis() + 3600000))
                .signWith(otherKey)
                .compact();

        assertThat(jwtUtil.isTokenValid(foreign)).isFalse();
        assertThatThrownBy(() -> jwtUtil.extractUserId(foreign))
                .isInstanceOf(Exception.class);
    }

    @Test
    void expiredTokenIsInvalidForParsing() {
        String expired = token("ACCESS", 1L, "USER", null, -1000);
        assertThatThrownBy(() -> jwtUtil.extractUserId(expired))
                .isInstanceOf(Exception.class);
    }
}
