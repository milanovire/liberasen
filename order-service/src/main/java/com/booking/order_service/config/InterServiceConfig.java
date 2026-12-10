package com.booking.order_service.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpHeaders;
import org.springframework.http.client.ClientHttpRequestInterceptor;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import java.util.Collections;

@Configuration
public class InterServiceConfig {

    @Value("${jwt.secret}")
    private String jwtSecret;

    @Bean("interServiceRestTemplate")
    public RestTemplate interServiceRestTemplate() {
        RestTemplate restTemplate = new RestTemplate();

        restTemplate.setInterceptors(Collections.singletonList(interServiceAuthInterceptor()));
        
        return restTemplate;
    }

    @Bean
    public ClientHttpRequestInterceptor interServiceAuthInterceptor() {
        return (request, body, execution) -> {
            request.getHeaders().add("X-Service-Name", "order-service");
            request.getHeaders().add("X-Internal-Call", "true");

            if (RequestContextHolder.getRequestAttributes() instanceof ServletRequestAttributes attributes) {
                String authorization = attributes.getRequest().getHeader(HttpHeaders.AUTHORIZATION);
                if (authorization != null && !authorization.isBlank()) {
                    request.getHeaders().set(HttpHeaders.AUTHORIZATION, authorization);
                }
            }

            return execution.execute(request, body);
        };
    }
}


























