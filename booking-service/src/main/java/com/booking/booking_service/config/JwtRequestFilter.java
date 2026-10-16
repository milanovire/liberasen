package com.booking.booking_service.config;

import com.booking.booking_service.security.JwtUtil;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.Collections;

@Component
@RequiredArgsConstructor
@Slf4j
public class JwtRequestFilter extends OncePerRequestFilter {

    private final JwtUtil jwtUtil;

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response,
                                    FilterChain filterChain) throws ServletException, IOException {
        
        try {
            String jwt = getJwtFromRequest(request);
            
                   if (StringUtils.hasText(jwt) && jwtUtil.isTokenValid(jwt) && jwtUtil.isAccessToken(jwt)) {
                       String username = jwtUtil.extractUsername(jwt);
                       String userRole = jwtUtil.extractRole(jwt);
                       Long userId = jwtUtil.extractUserId(jwt);
                       Long travelAgentId = jwtUtil.extractTravelAgentId(jwt);

                       log.debug("JWT Access Token validated successfully for user: {}", username);

                       if (username != null && SecurityContextHolder.getContext().getAuthentication() == null) {
                           UsernamePasswordAuthenticationToken authentication = 
                               new UsernamePasswordAuthenticationToken(
                                   username, 
                                   null, 
                                   Collections.singletonList(new SimpleGrantedAuthority("ROLE_" + userRole))
                               );
                           
                           authentication.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
                           SecurityContextHolder.getContext().setAuthentication(authentication);
                       }

                       request.setAttribute("userId", userId);
                       request.setAttribute("userRole", userRole);
                       if (travelAgentId != null) {
                           request.setAttribute("travelAgentId", travelAgentId);
                       }
                   } else if (StringUtils.hasText(jwt) && jwtUtil.isTokenValid(jwt) && jwtUtil.isRefreshToken(jwt)) {
                       log.debug("Refresh token detected, but access token required for booking operations");
                   } else {
                       log.debug("JWT Token not found or invalid");
                   }
        } catch (Exception ex) {
            log.error("Could not set user authentication in security context", ex);
        }
        
        filterChain.doFilter(request, response);
    }

    private String getJwtFromRequest(HttpServletRequest request) {
        String bearerToken = request.getHeader("Authorization");
        if (StringUtils.hasText(bearerToken) && bearerToken.startsWith("Bearer ")) {
            return bearerToken.substring(7);
        }
        return null;
    }
}









