package com.booking.booking_service.config;

import org.springframework.context.annotation.Bean;
import org.springframework.http.HttpMethod;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.authorization.AuthorizationDecision;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.Arrays;
import java.util.List;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

    private final JwtAuthenticationEntryPoint jwtAuthenticationEntryPoint;
    private final JwtRequestFilter jwtRequestFilter;

    public SecurityConfig(JwtAuthenticationEntryPoint jwtAuthenticationEntryPoint,
                         JwtRequestFilter jwtRequestFilter) {
        this.jwtAuthenticationEntryPoint = jwtAuthenticationEntryPoint;
        this.jwtRequestFilter = jwtRequestFilter;
    }

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http
            .csrf(AbstractHttpConfigurer::disable)
            .cors(cors -> cors.configurationSource(corsConfigurationSource()))
            .authorizeHttpRequests(authz -> authz
                .requestMatchers("/api/bookings/internal/**")
                    .access((authentication, context) ->
                        isInternalServiceCall(context.getRequest()) ? new AuthorizationDecision(true) : new AuthorizationDecision(false))
                .requestMatchers("/api/hotels/public/**").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/search").permitAll()
                .requestMatchers("/api/search/documents/**").hasAnyRole("ADMIN", "MANAGER")
                .requestMatchers("/api/hotels", "/api/hotels/search/**", "/api/hotels/*/rooms/**").hasAnyRole("USER", "ADMIN", "MANAGER", "TRAVEL_AGENT")
                .requestMatchers("/api/bookings", "/api/bookings/my-bookings", "/api/bookings/*").hasAnyRole("USER", "ADMIN", "MANAGER", "TRAVEL_AGENT")
                .requestMatchers("/api/hotels/admin/**").hasAnyRole("ADMIN", "MANAGER")
                .requestMatchers("/api/hotels/manager/**").hasRole("MANAGER")
                .requestMatchers("/api/bookings/admin/**").hasAnyRole("ADMIN", "MANAGER")
                .requestMatchers("/api/bookings/*/status").hasAnyRole("ADMIN", "MANAGER")
                .requestMatchers("/api/bookings/travel-agent/**").hasRole("TRAVEL_AGENT")

                .requestMatchers("/actuator/**").permitAll()

                .requestMatchers(request -> isInternalServiceCall(request)).permitAll()
                
                .anyRequest().authenticated()
            )
            .exceptionHandling(ex -> ex.authenticationEntryPoint(jwtAuthenticationEntryPoint))
            .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS));

        http.addFilterBefore(jwtRequestFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }

    private static boolean isInternalServiceCall(jakarta.servlet.http.HttpServletRequest request) {
        return request.getHeader("X-Internal-Call") != null
                && "order-service".equals(request.getHeader("X-Service-Name"));
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();
        configuration.setAllowedOriginPatterns(List.of("*"));
        configuration.setAllowedMethods(Arrays.asList("GET", "POST", "PUT", "DELETE", "OPTIONS"));
        configuration.setAllowedHeaders(List.of("*"));
        configuration.setAllowCredentials(true);
        configuration.setExposedHeaders(Arrays.asList("Set-Cookie"));
        
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }
}









