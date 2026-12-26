package com.booking.booking_service.service;

public interface TravelAgentClientAccessService {

    void assertAgentCanAccessClient(Long clientUserId, String authorizationHeader);
}
