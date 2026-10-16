package com.booking.order_service.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpHeaders;
import org.springframework.http.client.ClientHttpRequestInterceptor;
import org.springframework.web.client.RestTemplate;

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
            return execution.execute(request, body);
        };
    }
}


























