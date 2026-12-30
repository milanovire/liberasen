package com.booking.user_service.controller;

import com.booking.user_service.dto.RegisterStaffRequest;
import com.booking.user_service.dto.UserResponse;
import com.booking.user_service.entity.AuditLog;
import com.booking.user_service.entity.Role;
import com.booking.user_service.service.AuditService;
import com.booking.user_service.service.AvatarService;
import com.booking.user_service.service.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
@Slf4j
public class UserController {

    private final UserService userService;
    private final AuditService auditService;
    private final AvatarService avatarService;

    @GetMapping("/profile")
    @PreAuthorize("hasAnyRole('USER', 'ADMIN', 'MANAGER', 'TRAVEL_AGENT')")
    public ResponseEntity<UserResponse> getCurrentUserProfile(@RequestAttribute("userId") Long userId) {
        log.info("Profile request for user ID: {}", userId);
        UserResponse response = userService.getUserById(userId);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/internal/{id}")
    public ResponseEntity<UserResponse> getUserInternal(@PathVariable Long id) {
        log.info("Internal user lookup for ID: {}", id);
        UserResponse response = userService.getUserById(id);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<UserResponse> getUserById(@PathVariable Long id) {
        log.info("Get user request for ID: {}", id);
        UserResponse response = userService.getUserById(id);
        return ResponseEntity.ok(response);
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<List<UserResponse>> getAllUsers() {
        log.info("Get all users request");
        List<UserResponse> response = userService.getAllUsers();
        return ResponseEntity.ok(response);
    }

    @GetMapping("/role/{role}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<List<UserResponse>> getUsersByRole(@PathVariable Role role) {
        log.info("Get users by role request: {}", role);
        List<UserResponse> response = userService.getUsersByRole(role);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/travel-agent/{travelAgentId}/clients")
    @PreAuthorize("hasAnyRole('ADMIN', 'TRAVEL_AGENT')")
    public ResponseEntity<List<UserResponse>> getClientsByTravelAgent(@PathVariable Long travelAgentId) {
        log.info("Get clients by travel agent request: {}", travelAgentId);
        List<UserResponse> response = userService.getClientsByTravelAgent(travelAgentId);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/email/{email}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'TRAVEL_AGENT')")
    public ResponseEntity<UserResponse> getUserByEmail(@PathVariable String email) {
        log.info("Get user by email request: {}", email);
        UserResponse response = userService.getUserByEmail(email);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/travel-agent/register-client")
    @PreAuthorize("hasAnyRole('ADMIN', 'TRAVEL_AGENT')")
    public ResponseEntity<UserResponse> registerClientByAgent(
            @RequestBody com.booking.user_service.dto.RegisterClientByAgentRequest request,
            @RequestAttribute("userId") Long agentId) {
        log.info("Register client by agent request from agent ID: {}", agentId);
        UserResponse response = userService.registerClientByAgent(request, agentId);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/travel-agent/my-clients")
    @PreAuthorize("hasRole('TRAVEL_AGENT')")
    public ResponseEntity<List<com.booking.user_service.dto.AgentClientProfile>> getMyAgentClients(
            @RequestAttribute("userId") Long agentId) {
        log.info("Get my agent clients request for agent ID: {}", agentId);
        return ResponseEntity.ok(userService.getMyAgentClients(agentId));
    }

    @GetMapping("/travel-agent/search")
    @PreAuthorize("hasRole('TRAVEL_AGENT')")
    public ResponseEntity<List<com.booking.user_service.dto.ClientSearchResult>> searchClients(
            @RequestAttribute("userId") Long agentId,
            @RequestParam(required = false) String email,
            @RequestParam(required = false) String firstName,
            @RequestParam(required = false) String lastName,
            @RequestParam(required = false) String phone) {
        log.info("Client search request by agent ID: {}", agentId);
        return ResponseEntity.ok(userService.searchClients(agentId, email, firstName, lastName, phone));
    }

    @PostMapping("/travel-agent/clients/{clientId}/link-request")
    @PreAuthorize("hasRole('TRAVEL_AGENT')")
    public ResponseEntity<com.booking.user_service.dto.AgentLinkResponse> requestClientLink(
            @PathVariable Long clientId,
            @RequestAttribute("userId") Long agentId) {
        log.info("Link request from agent {} to client {}", agentId, clientId);
        return ResponseEntity.ok(userService.requestClientLink(clientId, agentId));
    }

    @GetMapping("/travel-agent/clients/{clientId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'TRAVEL_AGENT')")
    public ResponseEntity<com.booking.user_service.dto.AgentClientProfile> getAgentClientDetails(
            @PathVariable Long clientId,
            @RequestAttribute("userId") Long agentId) {
        log.info("Get agent client details: client {} by agent {}", clientId, agentId);
        return ResponseEntity.ok(userService.getAgentClientDetails(clientId, agentId));
    }

    @PutMapping("/travel-agent/clients/{clientId}")
    @PreAuthorize("hasRole('TRAVEL_AGENT')")
    public ResponseEntity<com.booking.user_service.dto.AgentClientProfile> updateAgentClient(
            @PathVariable Long clientId,
            @RequestAttribute("userId") Long agentId,
            @RequestBody com.booking.user_service.dto.UpdateAgentClientRequest request) {
        log.info("Update agent client: {} by agent {}", clientId, agentId);
        return ResponseEntity.ok(userService.updateAgentClient(clientId, agentId, request));
    }

    @DeleteMapping("/travel-agent/clients/{clientId}")
    @PreAuthorize("hasRole('TRAVEL_AGENT')")
    public ResponseEntity<Void> removeAgentClient(
            @PathVariable Long clientId,
            @RequestAttribute("userId") Long agentId) {
        log.info("Remove agent client: {} by agent {}", clientId, agentId);
        userService.removeAgentClient(clientId, agentId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/agent-links/pending")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<List<com.booking.user_service.dto.AgentLinkResponse>> getPendingAgentLinks(
            @RequestAttribute("userId") Long userId) {
        log.info("Get pending agent links for user ID: {}", userId);
        return ResponseEntity.ok(userService.getPendingAgentLinks(userId));
    }

    @PostMapping("/agent-links/{linkId}/confirm")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<com.booking.user_service.dto.AgentLinkResponse> confirmAgentLink(
            @PathVariable Long linkId,
            @RequestAttribute("userId") Long userId) {
        log.info("Confirm agent link {} by user {}", linkId, userId);
        return ResponseEntity.ok(userService.respondToAgentLink(linkId, userId, true));
    }

    @PostMapping("/agent-links/{linkId}/decline")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<com.booking.user_service.dto.AgentLinkResponse> declineAgentLink(
            @PathVariable Long linkId,
            @RequestAttribute("userId") Long userId) {
        log.info("Decline agent link {} by user {}", linkId, userId);
        return ResponseEntity.ok(userService.respondToAgentLink(linkId, userId, false));
    }

    @PostMapping("/admin/staff")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<UserResponse> createStaffAccount(@Valid @RequestBody RegisterStaffRequest request,
                                                           @RequestAttribute("userId") Long actorId) {
        log.info("Create staff account request for email: {}", request.getEmail());
        UserResponse response = userService.createStaffAccount(request, actorId);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> deleteUser(
            @PathVariable Long id,
            @RequestAttribute("userId") Long requesterId) {
        log.info("Delete user request for ID: {} by requester ID: {}", id, requesterId);
        userService.deleteUser(id, requesterId);
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/{id}/role")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<UserResponse> updateUserRole(@PathVariable Long id, @RequestParam Role role,
                                                       @RequestAttribute("userId") Long actorId) {
        log.info("Update user role request for ID: {} to role: {}", id, role);
        UserResponse response = userService.updateUserRole(id, role, actorId);
        return ResponseEntity.ok(response);
    }

    @PutMapping("/{id}/status")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<UserResponse> updateUserStatus(@PathVariable Long id, @RequestParam Boolean enabled,
                                                         @RequestAttribute("userId") Long actorId) {
        log.info("Update user status request for ID: {} to enabled: {}", id, enabled);
        UserResponse response = userService.updateUserStatus(id, enabled, actorId);
        return ResponseEntity.ok(response);
    }

    @PutMapping("/profile")
    @PreAuthorize("hasAnyRole('USER', 'ADMIN', 'MANAGER', 'TRAVEL_AGENT')")
    public ResponseEntity<UserResponse> updateCurrentUserProfile(
            @RequestAttribute("userId") Long userId,
            @RequestParam(required = false) String firstName,
            @RequestParam(required = false) String lastName,
            @RequestParam(required = false) String phone) {
        log.info("Update profile request for user ID: {}", userId);
        UserResponse response = userService.updateUserProfile(userId, firstName, lastName, phone);
        return ResponseEntity.ok(response);
    }

    @PutMapping("/profile/password")
    @PreAuthorize("hasAnyRole('USER', 'ADMIN', 'MANAGER', 'TRAVEL_AGENT')")
    public ResponseEntity<Void> changePassword(
            @RequestAttribute("userId") Long userId,
            @RequestParam String currentPassword,
            @RequestParam String newPassword) {
        log.info("Change password request for user ID: {}", userId);
        userService.changePassword(userId, currentPassword, newPassword);
        return ResponseEntity.ok().build();
    }

    @GetMapping("/stats/count-by-role/{role}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Long> getUserCountByRole(@PathVariable Role role) {
        log.info("Get user count by role request: {}", role);
        Long count = userService.getUserCountByRole(role);
        return ResponseEntity.ok(count);
    }

    @PostMapping("/profile/avatar")
    @PreAuthorize("hasAnyRole('USER', 'ADMIN', 'MANAGER', 'TRAVEL_AGENT')")
    public ResponseEntity<Void> uploadAvatar(
            @RequestAttribute("userId") Long userId,
            @RequestParam("file") org.springframework.web.multipart.MultipartFile file) {
        log.info("Avatar upload request for user ID: {}", userId);
        avatarService.uploadAvatar(userId, file);
        return ResponseEntity.ok().build();
    }

    @DeleteMapping("/profile/avatar")
    @PreAuthorize("hasAnyRole('USER', 'ADMIN', 'MANAGER', 'TRAVEL_AGENT')")
    public ResponseEntity<Void> deleteAvatar(@RequestAttribute("userId") Long userId) {
        log.info("Avatar delete request for user ID: {}", userId);
        avatarService.deleteAvatar(userId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/avatar/{userId}")
    public ResponseEntity<org.springframework.core.io.InputStreamResource> getAvatar(@PathVariable Long userId) {
        return avatarService.getAvatar(userId);
    }

    @GetMapping("/admin/audit-logs")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Page<AuditLog>> getAuditLogs(
            @RequestParam(required = false) String action,
            @RequestParam(required = false) String actorEmail,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "50") int size) {
        log.info("Get audit logs request: action={}, actorEmail={}, page={}, size={}", action, actorEmail, page, size);
        Page<AuditLog> response = auditService.search(action, actorEmail,
                PageRequest.of(page, Math.min(size, 200)));
        return ResponseEntity.ok(response);
    }

    @GetMapping("/admin/stats")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Object> getAdminStats() {
        log.info("Get admin stats request");
        
        Long userCount = userService.getUserCountByRole(Role.USER);
        Long managerCount = userService.getUserCountByRole(Role.MANAGER);
        Long travelAgentCount = userService.getUserCountByRole(Role.TRAVEL_AGENT);
        Long adminCount = userService.getUserCountByRole(Role.ADMIN);
        
        return ResponseEntity.ok(new Object() {
            public final Long users = userCount;
            public final Long managers = managerCount;
            public final Long travelAgents = travelAgentCount;
            public final Long admins = adminCount;
            public final Long total = userCount + managerCount + travelAgentCount + adminCount;
        });
    }
}


