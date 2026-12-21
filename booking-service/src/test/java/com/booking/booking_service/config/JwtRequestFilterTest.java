package com.booking.booking_service.config;

import com.booking.booking_service.security.JwtUtil;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.core.context.SecurityContextHolder;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class JwtRequestFilterTest {

    @Mock
    private JwtUtil jwtUtil;

    private JwtRequestFilter filter;

    @BeforeEach
    void setUp() {
        filter = new JwtRequestFilter(jwtUtil);
        SecurityContextHolder.clearContext();
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void validAccessTokenSetsAuthenticationAndAttributes() throws Exception {
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.addHeader("Authorization", "Bearer good-token");
        MockHttpServletResponse response = new MockHttpServletResponse();
        MockFilterChain chain = new MockFilterChain();

        when(jwtUtil.isTokenValid("good-token")).thenReturn(true);
        when(jwtUtil.isAccessToken("good-token")).thenReturn(true);
        when(jwtUtil.extractUsername("good-token")).thenReturn("user@example.com");
        when(jwtUtil.extractRole("good-token")).thenReturn("USER");
        when(jwtUtil.extractUserId("good-token")).thenReturn(42L);
        when(jwtUtil.extractTravelAgentId("good-token")).thenReturn(null);

        filter.doFilter(request, response, chain);

        assertThat(SecurityContextHolder.getContext().getAuthentication()).isNotNull();
        assertThat(SecurityContextHolder.getContext().getAuthentication().getName())
                .isEqualTo("user@example.com");
        assertThat(request.getAttribute("userId")).isEqualTo(42L);
        assertThat(request.getAttribute("userRole")).isEqualTo("USER");
        assertThat(request.getAttribute("travelAgentId")).isNull();
        assertThat(chain.getRequest()).isNotNull();
    }

    @Test
    void travelAgentTokenSetsTravelAgentId() throws Exception {
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.addHeader("Authorization", "Bearer agent-token");
        MockHttpServletResponse response = new MockHttpServletResponse();
        MockFilterChain chain = new MockFilterChain();

        when(jwtUtil.isTokenValid("agent-token")).thenReturn(true);
        when(jwtUtil.isAccessToken("agent-token")).thenReturn(true);
        when(jwtUtil.extractUsername("agent-token")).thenReturn("agent@example.com");
        when(jwtUtil.extractRole("agent-token")).thenReturn("TRAVEL_AGENT");
        when(jwtUtil.extractUserId("agent-token")).thenReturn(7L);
        when(jwtUtil.extractTravelAgentId("agent-token")).thenReturn(77L);

        filter.doFilter(request, response, chain);

        assertThat(request.getAttribute("travelAgentId")).isEqualTo(77L);
    }

    @Test
    void refreshTokenDoesNotAuthenticate() throws Exception {
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.addHeader("Authorization", "Bearer refresh-token");
        MockHttpServletResponse response = new MockHttpServletResponse();
        MockFilterChain chain = new MockFilterChain();

        when(jwtUtil.isTokenValid("refresh-token")).thenReturn(true);
        when(jwtUtil.isAccessToken("refresh-token")).thenReturn(false);
        when(jwtUtil.isRefreshToken("refresh-token")).thenReturn(true);

        filter.doFilter(request, response, chain);

        assertThat(SecurityContextHolder.getContext().getAuthentication()).isNull();
    }

    @Test
    void invalidTokenDoesNotAuthenticate() throws Exception {
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.addHeader("Authorization", "Bearer bad-token");
        MockHttpServletResponse response = new MockHttpServletResponse();
        MockFilterChain chain = new MockFilterChain();

        when(jwtUtil.isTokenValid("bad-token")).thenReturn(false);

        filter.doFilter(request, response, chain);

        assertThat(SecurityContextHolder.getContext().getAuthentication()).isNull();
        verify(jwtUtil, never()).extractUsername("bad-token");
    }

    @Test
    void missingHeaderPassesThrough() throws Exception {
        MockHttpServletRequest request = new MockHttpServletRequest();
        MockHttpServletResponse response = new MockHttpServletResponse();
        MockFilterChain chain = new MockFilterChain();

        filter.doFilter(request, response, chain);

        assertThat(SecurityContextHolder.getContext().getAuthentication()).isNull();
        verify(jwtUtil, never()).isTokenValid(org.mockito.ArgumentMatchers.anyString());
    }

    @Test
    void nonBearerHeaderIgnored() throws Exception {
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.addHeader("Authorization", "Basic abc");
        MockHttpServletResponse response = new MockHttpServletResponse();
        MockFilterChain chain = new MockFilterChain();

        filter.doFilter(request, response, chain);

        verify(jwtUtil, never()).isTokenValid(org.mockito.ArgumentMatchers.anyString());
    }
}
