package com.booking.user_service.dto;

import com.booking.user_service.entity.Role;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AgentClientProfile {

    private Long id;
    private String firstName;
    private String lastName;
    private String email;
    private String phone;
    private String country;
    private Role role;
    private Boolean enabled;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private Long travelAgentId;
    private String notes;
    private String linkStatus;
}
