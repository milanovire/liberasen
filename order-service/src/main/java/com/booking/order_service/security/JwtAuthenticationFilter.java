package com.booking.order_service.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.Collections;

@Component
@RequiredArgsConstructor
@Slf4j
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private final JwtUtil jwtUtil;

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {

        final String authHeader = request.getHeader("Authorization");
        final String jwt;
        final String username;

        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            log.debug("JWT Token not found or invalid. Auth header: {}", authHeader);
            filterChain.doFilter(request, response);
            return;
        }

        jwt = authHeader.substring(7);

        try {
            if (!jwtUtil.isTokenValid(jwt) || !jwtUtil.isAccessToken(jwt)) {
                log.debug("JWT Token validation failed or not an access token for token: {}", jwt.substring(0, Math.min(20, jwt.length())) + "...");
                filterChain.doFilter(request, response);
                return;
            }

            username = jwtUtil.extractUsername(jwt);
            Long userId = jwtUtil.extractUserId(jwt);
            String role = jwtUtil.extractRole(jwt);
            Long travelAgentId = jwtUtil.extractTravelAgentId(jwt);

            if (username != null && SecurityContextHolder.getContext().getAuthentication() == null) {
                SimpleGrantedAuthority authority = new SimpleGrantedAuthority("ROLE_" + role);
                
                UsernamePasswordAuthenticationToken authToken = new UsernamePasswordAuthenticationToken(
                        username, null, Collections.singletonList(authority));


                request.setAttribute("userId", userId);
                request.setAttribute("userRole", role);
                if (travelAgentId != null) {
                    request.setAttribute("travelAgentId", travelAgentId);
                }

                SecurityContextHolder.getContext().setAuthentication(authToken);
                log.debug("JWT Token validated successfully for user: {}", username);
            }
        } catch (Exception e) {
            log.error("JWT Token validation failed: {}", e.getMessage());
        }

        filterChain.doFilter(request, response);
    }
}











