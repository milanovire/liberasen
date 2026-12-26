package com.booking.user_service.dto;

import com.booking.user_service.entity.AgentClientStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AgentLinkResponse {

    private Long id;
    private Long agentId;
    private String agentFirstName;
    private String agentLastName;
    private String agentEmail;
    private Long clientId;
    private String clientFirstName;
    private String clientLastName;
    private String clientEmail;
    private AgentClientStatus status;
    private LocalDateTime createdAt;
}
