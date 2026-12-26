package com.booking.booking_service.service;

import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestTemplate;

@Service
@RequiredArgsConstructor
public class RestTravelAgentClientAccessService implements TravelAgentClientAccessService {

    private final RestTemplate restTemplate;

    @Value("${user.service.url:http://localhost:8081}")
    private String userServiceUrl;

    @Override
    public void assertAgentCanAccessClient(Long clientUserId, String authorizationHeader) {
        if (clientUserId == null) {
            throw new IllegalArgumentException("Client user ID is required");
        }
        if (authorizationHeader == null || authorizationHeader.isBlank()) {
            throw new AccessDeniedException("Authorization header is required");
        }

        HttpHeaders headers = new HttpHeaders();
        headers.set(HttpHeaders.AUTHORIZATION, authorizationHeader);
        HttpEntity<Void> entity = new HttpEntity<>(headers);

        try {
            ResponseEntity<String> response = restTemplate.exchange(
                    userServiceUrl + "/api/users/travel-agent/clients/{clientId}",
                    HttpMethod.GET,
                    entity,
                    String.class,
                    clientUserId);
            if (!response.getStatusCode().is2xxSuccessful()) {
                throw new AccessDeniedException("You are not authorized to book for this client");
            }
        } catch (HttpClientErrorException.Forbidden | HttpClientErrorException.NotFound e) {
            throw new AccessDeniedException("You are not authorized to book for this client");
        } catch (RestClientException e) {
            throw new IllegalStateException("Unable to verify client access", e);
        }
    }
}
