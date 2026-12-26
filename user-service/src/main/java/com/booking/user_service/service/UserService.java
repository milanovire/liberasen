package com.booking.user_service.service;

import com.booking.user_service.dto.AuthResponse;
import com.booking.user_service.dto.ForgotPasswordRequest;
import com.booking.user_service.dto.LoginRequest;
import com.booking.user_service.dto.RegisterRequest;
import com.booking.user_service.dto.RegisterStaffRequest;
import com.booking.user_service.dto.ResetPasswordRequest;
import com.booking.user_service.dto.UserResponse;
import com.booking.user_service.dto.AgentClientProfile;
import com.booking.user_service.dto.AgentLinkResponse;
import com.booking.user_service.dto.ClientSearchResult;
import com.booking.user_service.dto.UpdateAgentClientRequest;
import com.booking.user_service.entity.AgentClientLink;
import com.booking.user_service.entity.AgentClientStatus;
import com.booking.user_service.entity.PasswordResetCode;
import com.booking.user_service.entity.Role;
import com.booking.user_service.entity.User;
import com.booking.user_service.repository.AgentClientLinkRepository;
import com.booking.user_service.repository.PasswordResetCodeRepository;
import com.booking.user_service.repository.UserRepository;
import com.booking.user_service.security.JwtUtil;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestTemplate;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class UserService {

    private static final String SUPER_ADMIN_EMAIL = "admin@liberasen.com";
    private static final String STAFF_EMAIL_DOMAIN = "@liberasen.com";
    private static final List<Role> STAFF_ROLES = List.of(Role.MANAGER, Role.ADMIN, Role.TRAVEL_AGENT);
    private static final Pattern PHONE_PATTERN = Pattern.compile("^\\+[0-9]{1,15}$");
    private static final SecureRandom RANDOM = new SecureRandom();
    private static final int RESET_CODE_TTL_MINUTES = 10;
    private static final int RESET_CODE_MAX_ATTEMPTS = 5;

    private final UserRepository userRepository;
    private final PasswordResetCodeRepository passwordResetCodeRepository;
    private final AgentClientLinkRepository agentClientLinkRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;
    private final AuthenticationManager authenticationManager;
    private final RestTemplate restTemplate;
    private final AuditService auditService;

    @Value("${notification.service.url:http://localhost:8085}")
    private String notificationServiceUrl;

    private void validatePhone(String phone) {
        if (phone == null || phone.isBlank()) {
            throw new IllegalArgumentException("Phone number is required");
        }
        if (!PHONE_PATTERN.matcher(phone.trim()).matches()) {
            throw new IllegalArgumentException("Phone must start with + followed by 1-15 digits");
        }
    }

    public AuthResponse register(RegisterRequest request) {
        log.info("Registering new user with email: {}", request.getEmail());
        validatePhone(request.getPhone());

        if (userRepository.existsByEmail(request.getEmail())) {
            throw new IllegalArgumentException("Email already exists");
        }

        User user = User.builder()
                .firstName(request.getFirstName())
                .lastName(request.getLastName())
                .email(request.getEmail())
                .phone(request.getPhone())
                .password(passwordEncoder.encode(request.getPassword()))
                .role(Role.USER)
                .enabled(true)
                .travelAgentId(request.getTravelAgentId())
                .build();

        User savedUser = userRepository.save(user);
        log.info("User registered successfully with ID: {}", savedUser.getId());
        auditService.record(savedUser, "USER_REGISTERED", "USER", savedUser.getId(),
                "Registered account " + savedUser.getEmail());

        return createAuthResponse(savedUser);
    }

    public AuthResponse login(LoginRequest request) {
        log.info("Attempting login for user: {}", request.getEmail());
        
        try {
            Authentication authentication = authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(
                            request.getEmail(),
                            request.getPassword()
                    )
            );

            User user = userRepository.findByEmail(request.getEmail())
                    .orElseThrow(() -> new IllegalArgumentException("User not found"));

            log.info("User logged in successfully: {}", user.getEmail());
            auditService.record(user, "LOGIN_SUCCESS", "USER", user.getId(), null);
            return createAuthResponse(user);

        } catch (AuthenticationException e) {
            log.error("Authentication failed for user: {}", request.getEmail());
            auditService.record(null, "LOGIN_FAILED", "USER", null,
                    "Failed login attempt for " + request.getEmail());
            throw new BadCredentialsException("Invalid email or password");
        }
    }

    public void forgotPassword(ForgotPasswordRequest request) {
        String email = request.getEmail().trim().toLowerCase();
        log.info("Password reset requested for email: {}", email);

        userRepository.findByEmail(email).ifPresent(user -> {
            String code = String.format("%06d", RANDOM.nextInt(1_000_000));

            passwordResetCodeRepository.findByEmailOrderByCreatedAtDesc(email)
                    .forEach(c -> {
                        c.setUsed(true);
                        passwordResetCodeRepository.save(c);
                    });

            passwordResetCodeRepository.save(PasswordResetCode.builder()
                    .email(email)
                    .codeHash(passwordEncoder.encode(code))
                    .expiresAt(LocalDateTime.now().plusMinutes(RESET_CODE_TTL_MINUTES))
                    .attempts(0)
                    .used(false)
                    .createdAt(LocalDateTime.now())
                    .build());

            sendCodeEmail(user, code, "PASSWORD_RESET",
                    "Your Liberasen password reset code",
                    "Your password reset code is: " + code
                            + ". It expires in " + RESET_CODE_TTL_MINUTES + " minutes."
                            + " If you did not request this, you can ignore this email.");
        });
    }

    private void sendCodeEmail(User user, String code, String type, String subject, String content) {
        try {
            Map<String, Object> payload = new HashMap<>();
            payload.put("userId", user.getId());
            payload.put("userEmail", user.getEmail());
            payload.put("userFirstName", user.getFirstName());
            payload.put("userLastName", user.getLastName());
            payload.put("type", type);
            payload.put("subject", subject);
            payload.put("content", content);

            restTemplate.postForEntity(notificationServiceUrl + "/api/notifications", payload, String.class);
            log.info("Notification email ({}) sent to: {}", type, user.getEmail());
        } catch (Exception e) {
            log.error("Failed to send notification email ({}) to: {}", type, user.getEmail(), e);
        }
    }

    public void resetPassword(ResetPasswordRequest request) {
        String email = request.getEmail().trim().toLowerCase();
        log.info("Password reset attempt for email: {}", email);

        PasswordResetCode resetCode = passwordResetCodeRepository
                .findFirstByEmailAndUsedFalseOrderByCreatedAtDesc(email)
                .orElseThrow(() -> new IllegalArgumentException("No reset code found. Request a new one."));

        if (resetCode.getExpiresAt().isBefore(LocalDateTime.now())) {
            throw new IllegalArgumentException("Reset code has expired. Request a new one.");
        }
        if (resetCode.getAttempts() >= RESET_CODE_MAX_ATTEMPTS) {
            resetCode.setUsed(true);
            passwordResetCodeRepository.save(resetCode);
            throw new IllegalArgumentException("Too many attempts. Request a new code.");
        }
        if (!passwordEncoder.matches(request.getCode().trim(), resetCode.getCodeHash())) {
            resetCode.setAttempts(resetCode.getAttempts() + 1);
            passwordResetCodeRepository.save(resetCode);
            throw new IllegalArgumentException("Invalid reset code");
        }

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        user.setPassword(passwordEncoder.encode(request.getNewPassword()));
        userRepository.save(user);

        resetCode.setUsed(true);
        passwordResetCodeRepository.save(resetCode);

        auditService.record(user, "PASSWORD_RESET_COMPLETED", "USER", user.getId(),
                "Password reset completed");
        log.info("Password reset successfully for user: {}", email);
    }

    @Transactional(readOnly = true)
    public UserResponse getUserById(Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        return mapToUserResponse(user);
    }

    @Transactional(readOnly = true)
    public UserResponse getUserByEmail(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        return mapToUserResponse(user);
    }

    @Transactional(readOnly = true)
    public List<UserResponse> getAllUsers() {
        return userRepository.findAll().stream()
                .map(this::mapToUserResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<UserResponse> getUsersByRole(Role role) {
        return userRepository.findByRole(role).stream()
                .map(this::mapToUserResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<UserResponse> getClientsByTravelAgent(Long travelAgentId) {
        Set<Long> clientIds = new java.util.HashSet<>();
        userRepository.findByTravelAgentId(travelAgentId).forEach(u -> clientIds.add(u.getId()));
        agentClientLinkRepository.findByAgentIdAndStatus(travelAgentId, AgentClientStatus.ACTIVE)
                .forEach(l -> clientIds.add(l.getClientId()));
        return clientIds.stream()
                .map(id -> userRepository.findById(id).orElse(null))
                .filter(u -> u != null && u.getRole() == Role.USER)
                .map(this::mapToUserResponse)
                .collect(Collectors.toList());
    }

    public UserResponse createStaffAccount(RegisterStaffRequest request, Long actorId) {
        String email = request.getEmail().trim().toLowerCase();
        log.info("Creating staff account with email: {}", email);

        if (!email.endsWith(STAFF_EMAIL_DOMAIN)) {
            throw new IllegalArgumentException("Staff email must end with " + STAFF_EMAIL_DOMAIN);
        }
        if (userRepository.existsByEmail(email)) {
            throw new IllegalArgumentException("Email already exists");
        }

        Role role;
        try {
            role = Role.valueOf(request.getRole().trim().toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new IllegalArgumentException("Role must be MANAGER, ADMIN or TRAVEL_AGENT");
        }
        if (!STAFF_ROLES.contains(role)) {
            throw new IllegalArgumentException("Role must be MANAGER, ADMIN or TRAVEL_AGENT");
        }
        validatePhone(request.getPhone());

        User user = User.builder()
                .firstName(request.getFirstName().trim())
                .lastName(request.getLastName().trim())
                .email(email)
                .phone(request.getPhone())
                .password(passwordEncoder.encode(request.getPassword()))
                .role(role)
                .enabled(true)
                .build();

        User savedUser = userRepository.save(user);
        if (role == Role.TRAVEL_AGENT) {
            savedUser.setTravelAgentId(savedUser.getId());
            savedUser = userRepository.save(savedUser);
        }
        log.info("Staff account created with ID: {} and role: {}", savedUser.getId(), role);
        auditService.recordByActorId(actorId, "STAFF_CREATED", "USER", savedUser.getId(),
                "Created staff account " + savedUser.getEmail() + " with role " + role);
        return mapToUserResponse(savedUser);
    }

    public void deleteUser(Long userId, Long requesterId) {
        User target = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        User requester = userRepository.findById(requesterId)
                .orElseThrow(() -> new IllegalArgumentException("Requester not found"));

        if (userId.equals(requesterId)) {
            throw new IllegalArgumentException("You cannot delete your own account");
        }
        if (target.getRole() == Role.ADMIN
                && !SUPER_ADMIN_EMAIL.equalsIgnoreCase(requester.getEmail())) {
            throw new AccessDeniedException("Only " + SUPER_ADMIN_EMAIL + " can delete administrator accounts");
        }
        if (target.getEmail() == null
                || !target.getEmail().toLowerCase().endsWith(STAFF_EMAIL_DOMAIN)) {
            throw new IllegalArgumentException("Only " + STAFF_EMAIL_DOMAIN + " accounts can be removed");
        }

        userRepository.delete(target);
        auditService.record(requester, "USER_DELETED", "USER", target.getId(),
                "Deleted user " + target.getEmail() + " (role " + target.getRole() + ")");
        log.info("User {} deleted by {}", target.getEmail(), requester.getEmail());
    }

    public UserResponse registerClientByAgent(com.booking.user_service.dto.RegisterClientByAgentRequest request, Long agentId) {
        log.info("Registering client by agent: {} for agent ID: {}", request.getEmail(), agentId);

        if (userRepository.findByEmail(request.getEmail()).isPresent()) {
            throw new IllegalArgumentException("User with email " + request.getEmail() + " already exists");
        }
        validatePhone(request.getPhone());

        byte[] randomBytes = new byte[24];
        RANDOM.nextBytes(randomBytes);
        String tempPassword = java.util.Base64.getUrlEncoder().withoutPadding().encodeToString(randomBytes);

        User user = User.builder()
                .firstName(request.getFirstName())
                .lastName(request.getLastName())
                .email(request.getEmail())
                .phone(request.getPhone())
                .password(passwordEncoder.encode(tempPassword))
                .role(Role.USER)
                .enabled(true)
                .country(request.getCountry())
                .travelAgentId(request.getTravelAgentId() != null ? request.getTravelAgentId() : agentId)
                .build();

        User savedUser = userRepository.save(user);

        agentClientLinkRepository.save(AgentClientLink.builder()
                .agentId(request.getTravelAgentId() != null ? request.getTravelAgentId() : agentId)
                .clientId(savedUser.getId())
                .status(AgentClientStatus.ACTIVE)
                .build());

        sendAccountActivationEmail(savedUser);

        auditService.recordByActorId(agentId, "CLIENT_REGISTERED", "USER", savedUser.getId(),
                "Registered client " + savedUser.getEmail() + " for agent " + agentId);

        log.info("Client registered successfully by agent: {} with ID: {}", request.getEmail(), savedUser.getId());
        return mapToUserResponse(savedUser);
    }

    private void sendAccountActivationEmail(User user) {
        String code = String.format("%06d", RANDOM.nextInt(1_000_000));

        passwordResetCodeRepository.findByEmailOrderByCreatedAtDesc(user.getEmail())
                .forEach(c -> {
                    c.setUsed(true);
                    passwordResetCodeRepository.save(c);
                });

        passwordResetCodeRepository.save(PasswordResetCode.builder()
                .email(user.getEmail())
                .codeHash(passwordEncoder.encode(code))
                .expiresAt(LocalDateTime.now().plusMinutes(RESET_CODE_TTL_MINUTES))
                .attempts(0)
                .used(false)
                .createdAt(LocalDateTime.now())
                .build());

        sendCodeEmail(user, code, "ACCOUNT_ACTIVATION",
                "Activate your Liberasen account",
                "Hello " + user.getFirstName() + ", your Liberasen customer account has been created"
                        + " by your travel agent. Your activation code is: " + code
                        + ". It expires in " + RESET_CODE_TTL_MINUTES + " minutes."
                        + " Use it on the password reset page to set your password and activate your account."
                        + " If you were not expecting this, you can ignore this email.");
    }

    private Optional<AgentClientLink> findActiveLink(Long agentId, Long clientId) {
        return agentClientLinkRepository.findByAgentIdAndClientId(agentId, clientId)
                .filter(l -> l.getStatus() == AgentClientStatus.ACTIVE);
    }

    private boolean isAssociated(User client, Long agentId) {
        if (agentId.equals(client.getTravelAgentId())) {
            return true;
        }
        return findActiveLink(agentId, client.getId()).isPresent();
    }

    private AgentClientProfile toClientProfile(User client, Long agentId) {
        AgentClientLink link = agentClientLinkRepository
                .findByAgentIdAndClientId(agentId, client.getId())
                .orElse(null);
        String linkStatus = link != null ? link.getStatus().name()
                : (agentId.equals(client.getTravelAgentId()) ? "ACTIVE" : null);
        return AgentClientProfile.builder()
                .id(client.getId())
                .firstName(client.getFirstName())
                .lastName(client.getLastName())
                .email(client.getEmail())
                .phone(client.getPhone())
                .country(client.getCountry())
                .role(client.getRole())
                .enabled(client.getEnabled())
                .createdAt(client.getCreatedAt())
                .updatedAt(client.getUpdatedAt())
                .travelAgentId(client.getTravelAgentId())
                .notes(link != null ? link.getNotes() : null)
                .linkStatus(linkStatus)
                .build();
    }

    @Transactional(readOnly = true)
    public List<AgentClientProfile> getMyAgentClients(Long agentId) {
        Set<Long> clientIds = new java.util.HashSet<>();
        userRepository.findByTravelAgentId(agentId).forEach(u -> clientIds.add(u.getId()));
        agentClientLinkRepository.findByAgentIdAndStatus(agentId, AgentClientStatus.ACTIVE)
                .forEach(l -> clientIds.add(l.getClientId()));

        return clientIds.stream()
                .map(id -> userRepository.findById(id).orElse(null))
                .filter(u -> u != null && u.getRole() == Role.USER)
                .map(u -> toClientProfile(u, agentId))
                .sorted((a, b) -> {
                    String an = (a.getFirstName() + " " + a.getLastName()).toLowerCase();
                    String bn = (b.getFirstName() + " " + b.getLastName()).toLowerCase();
                    return an.compareTo(bn);
                })
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public AgentClientProfile getAgentClientDetails(Long clientId, Long agentId) {
        User client = userRepository.findById(clientId)
                .orElseThrow(() -> new IllegalArgumentException("Client not found"));
        if (!isAssociated(client, agentId)) {
            throw new AccessDeniedException("You are not associated with this client");
        }
        return toClientProfile(client, agentId);
    }

    private static String maskEmail(String email) {
        int at = email.indexOf('@');
        if (at <= 0) return "***";
        return email.charAt(0) + "***" + email.substring(at);
    }

    private static String maskPhone(String phone) {
        if (phone == null || phone.length() <= 4) return "***";
        return "***" + phone.substring(phone.length() - 2);
    }

    @Transactional(readOnly = true)
    public List<ClientSearchResult> searchClients(Long agentId, String email, String firstName,
                                                  String lastName, String phone) {
        String e = email == null ? "" : email.trim().toLowerCase();
        String fn = firstName == null ? "" : firstName.trim().toLowerCase();
        String ln = lastName == null ? "" : lastName.trim().toLowerCase();
        String ph = phone == null ? "" : phone.trim();

        if (e.isEmpty() && fn.isEmpty() && ln.isEmpty() && ph.isEmpty()) {
            return List.of();
        }

        return userRepository.findAll().stream()
                .filter(u -> u.getRole() == Role.USER)
                .filter(u -> e.isEmpty() || u.getEmail().toLowerCase().contains(e))
                .filter(u -> fn.isEmpty()
                        || (u.getFirstName() != null && u.getFirstName().toLowerCase().contains(fn)))
                .filter(u -> ln.isEmpty()
                        || (u.getLastName() != null && u.getLastName().toLowerCase().contains(ln)))
                .filter(u -> ph.isEmpty()
                        || (u.getPhone() != null && u.getPhone().contains(ph)))
                .limit(20)
                .map(u -> {
                    Optional<AgentClientLink> link = agentClientLinkRepository
                            .findByAgentIdAndClientId(agentId, u.getId());
                    boolean linked = u.getTravelAgentId() != null && u.getTravelAgentId().equals(agentId)
                            || link.map(l -> l.getStatus() == AgentClientStatus.ACTIVE).orElse(false);
                    String linkStatus = link.map(l -> l.getStatus().name()).orElse(null);
                    if (linked) linkStatus = "ACTIVE";
                    boolean pending = link.map(l -> l.getStatus() == AgentClientStatus.PENDING).orElse(false);
                    return ClientSearchResult.builder()
                            .id(u.getId())
                            .firstName(u.getFirstName())
                            .lastName(u.getLastName())
                            .email(linked ? u.getEmail() : maskEmail(u.getEmail()))
                            .phone(linked ? u.getPhone() : maskPhone(u.getPhone()))
                            .role(u.getRole())
                            .enabled(u.getEnabled())
                            .linked(linked)
                            .linkStatus(linked ? "ACTIVE" : (pending ? "PENDING" : linkStatus))
                            .build();
                })
                .collect(Collectors.toList());
    }

    public AgentLinkResponse requestClientLink(Long clientId, Long agentId) {
        User client = userRepository.findById(clientId)
                .orElseThrow(() -> new IllegalArgumentException("Client not found"));

        if (!client.getRole().equals(Role.USER)) {
            throw new IllegalArgumentException("Only customer accounts can be associated with an agent");
        }
        if (clientId.equals(agentId)) {
            throw new IllegalArgumentException("You cannot associate your own account");
        }

        Optional<AgentClientLink> existing = agentClientLinkRepository
                .findByAgentIdAndClientId(agentId, clientId);
        if (existing.isPresent() && existing.get().getStatus() == AgentClientStatus.ACTIVE) {
            throw new IllegalArgumentException("This client is already associated with you");
        }
        if (agentId.equals(client.getTravelAgentId())) {
            throw new IllegalArgumentException("This client is already associated with you");
        }
        if (existing.isPresent() && existing.get().getStatus() == AgentClientStatus.PENDING) {
            return toLinkResponse(existing.get());
        }

        AgentClientLink link = existing.orElseGet(() -> AgentClientLink.builder()
                .agentId(agentId)
                .clientId(clientId)
                .build());
        link.setStatus(AgentClientStatus.PENDING);
        AgentClientLink saved = agentClientLinkRepository.save(link);

        auditService.recordByActorId(agentId, "AGENT_LINK_REQUESTED", "USER", clientId,
                "Requested association with client " + client.getEmail());
        log.info("Agent {} requested link to client {}", agentId, clientId);
        return toLinkResponse(saved);
    }

    public AgentLinkResponse respondToAgentLink(Long linkId, Long userId, boolean accept) {
        AgentClientLink link = agentClientLinkRepository.findById(linkId)
                .orElseThrow(() -> new IllegalArgumentException("Link request not found"));

        if (!link.getClientId().equals(userId)) {
            throw new AccessDeniedException("This link request does not belong to you");
        }
        if (link.getStatus() != AgentClientStatus.PENDING) {
            throw new IllegalArgumentException("This link request has already been processed");
        }

        User client = userRepository.findById(link.getClientId())
                .orElseThrow(() -> new IllegalArgumentException("Client not found"));

        if (accept) {
            link.setStatus(AgentClientStatus.ACTIVE);
            client.setTravelAgentId(link.getAgentId());
            userRepository.save(client);
            auditService.record(client, "AGENT_LINK_CONFIRMED", "USER", client.getId(),
                    "Confirmed association with agent " + link.getAgentId());
            log.info("Client {} confirmed link to agent {}", userId, link.getAgentId());
        } else {
            link.setStatus(AgentClientStatus.ENDED);
            auditService.record(client, "AGENT_LINK_DECLINED", "USER", client.getId(),
                    "Declined association with agent " + link.getAgentId());
            log.info("Client {} declined link to agent {}", userId, link.getAgentId());
        }

        return toLinkResponse(agentClientLinkRepository.save(link));
    }

    @Transactional(readOnly = true)
    public List<AgentLinkResponse> getPendingAgentLinks(Long userId) {
        return agentClientLinkRepository.findByClientIdAndStatus(userId, AgentClientStatus.PENDING)
                .stream()
                .map(this::toLinkResponse)
                .collect(Collectors.toList());
    }

    public AgentClientProfile updateAgentClient(Long clientId, Long agentId, UpdateAgentClientRequest request) {
        User client = userRepository.findById(clientId)
                .orElseThrow(() -> new IllegalArgumentException("Client not found"));
        if (!isAssociated(client, agentId)) {
            throw new AccessDeniedException("You are not associated with this client");
        }

        if (request.getFirstName() != null && !request.getFirstName().isBlank()) {
            client.setFirstName(request.getFirstName().trim());
        }
        if (request.getLastName() != null && !request.getLastName().isBlank()) {
            client.setLastName(request.getLastName().trim());
        }
        if (request.getPhone() != null && !request.getPhone().isBlank()) {
            validatePhone(request.getPhone());
            client.setPhone(request.getPhone().trim());
        }
        if (request.getCountry() != null) {
            client.setCountry(request.getCountry().trim().isEmpty() ? null : request.getCountry().trim());
        }
        userRepository.save(client);

        if (request.getNotes() != null) {
            AgentClientLink link = agentClientLinkRepository
                    .findByAgentIdAndClientId(agentId, clientId)
                    .orElseGet(() -> AgentClientLink.builder()
                            .agentId(agentId)
                            .clientId(clientId)
                            .status(AgentClientStatus.ACTIVE)
                            .build());
            if (link.getStatus() == AgentClientStatus.ENDED) {
                link.setStatus(AgentClientStatus.ACTIVE);
            }
            link.setNotes(request.getNotes());
            agentClientLinkRepository.save(link);
        }

        auditService.recordByActorId(agentId, "CLIENT_UPDATED", "USER", clientId,
                "Updated client profile for " + client.getEmail());
        return toClientProfile(client, agentId);
    }

    public void removeAgentClient(Long clientId, Long agentId) {
        User client = userRepository.findById(clientId)
                .orElseThrow(() -> new IllegalArgumentException("Client not found"));
        if (!isAssociated(client, agentId)) {
            throw new AccessDeniedException("You are not associated with this client");
        }

        agentClientLinkRepository.findByAgentIdAndClientId(agentId, clientId)
                .ifPresent(link -> {
                    link.setStatus(AgentClientStatus.ENDED);
                    agentClientLinkRepository.save(link);
                });
        if (agentId.equals(client.getTravelAgentId())) {
            client.setTravelAgentId(null);
            userRepository.save(client);
        }

        auditService.recordByActorId(agentId, "CLIENT_UNLINKED", "USER", clientId,
                "Ended association with client " + client.getEmail());
        log.info("Agent {} ended association with client {}", agentId, clientId);
    }

    private AgentLinkResponse toLinkResponse(AgentClientLink link) {
        User agent = userRepository.findById(link.getAgentId()).orElse(null);
        User client = userRepository.findById(link.getClientId()).orElse(null);
        return AgentLinkResponse.builder()
                .id(link.getId())
                .agentId(link.getAgentId())
                .agentFirstName(agent != null ? agent.getFirstName() : null)
                .agentLastName(agent != null ? agent.getLastName() : null)
                .agentEmail(agent != null ? agent.getEmail() : null)
                .clientId(link.getClientId())
                .clientFirstName(client != null ? client.getFirstName() : null)
                .clientLastName(client != null ? client.getLastName() : null)
                .clientEmail(client != null ? client.getEmail() : null)
                .status(link.getStatus())
                .createdAt(link.getCreatedAt())
                .build();
    }

    public UserResponse updateUserRole(Long userId, Role newRole, Long actorId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        if (user.getRole() == Role.ADMIN) {
            throw new IllegalArgumentException("Administrator accounts cannot have their role changed");
        }

        boolean staffDomainRequired = newRole == Role.MANAGER || newRole == Role.ADMIN;
        if (staffDomainRequired
                && (user.getEmail() == null
                || !user.getEmail().toLowerCase().endsWith(STAFF_EMAIL_DOMAIN))) {
            throw new IllegalArgumentException("Only " + STAFF_EMAIL_DOMAIN + " accounts can be assigned MANAGER or ADMIN roles");
        }

        Role oldRole = user.getRole();
        user.setRole(newRole);
        if (newRole == Role.TRAVEL_AGENT) {
            user.setTravelAgentId(userId);
        } else if (user.getTravelAgentId() != null && user.getTravelAgentId().equals(userId)) {
            user.setTravelAgentId(null);
        }
        User updatedUser = userRepository.save(user);

        auditService.recordByActorId(actorId, "ROLE_CHANGED", "USER", userId,
                "Changed role of " + user.getEmail() + " from " + oldRole + " to " + newRole);
        log.info("User role updated for user ID: {} to role: {}", userId, newRole);
        return mapToUserResponse(updatedUser);
    }

    public UserResponse updateUserStatus(Long userId, Boolean enabled, Long actorId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        user.setEnabled(enabled);
        User updatedUser = userRepository.save(user);

        auditService.recordByActorId(actorId, "STATUS_CHANGED", "USER", userId,
                (enabled ? "Enabled" : "Disabled") + " account " + user.getEmail());
        log.info("User status updated for user ID: {} to enabled: {}", userId, enabled);
        return mapToUserResponse(updatedUser);
    }

    public UserResponse updateUserProfile(Long userId, String firstName, String lastName, String phone) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        
        if (firstName != null && !firstName.trim().isEmpty()) {
            user.setFirstName(firstName.trim());
        }
        if (lastName != null && !lastName.trim().isEmpty()) {
            user.setLastName(lastName.trim());
        }
        if (phone != null && !phone.trim().isEmpty()) {
            validatePhone(phone);
            user.setPhone(phone.trim());
        }
        
        User updatedUser = userRepository.save(user);

        auditService.record(user, "PROFILE_UPDATED", "USER", userId, "Profile updated");
        log.info("User profile updated for user ID: {}", userId);
        return mapToUserResponse(updatedUser);
    }

    public void changePassword(Long userId, String currentPassword, String newPassword) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        if (currentPassword == null || !passwordEncoder.matches(currentPassword, user.getPassword())) {
            throw new IllegalArgumentException("Current password is incorrect");
        }
        if (newPassword == null || newPassword.length() < 8) {
            throw new IllegalArgumentException("New password must be at least 8 characters");
        }
        user.setPassword(passwordEncoder.encode(newPassword));
        userRepository.save(user);
        auditService.record(user, "PASSWORD_CHANGED", "USER", userId, "Password changed");
        log.info("Password changed for user ID: {}", userId);
    }

    @Transactional(readOnly = true)
    public Long getUserCountByRole(Role role) {
        return userRepository.countByRole(role);
    }

    @Transactional(readOnly = true)
    public AuthResponse refreshToken(String refreshToken) {
        try {
            if (!jwtUtil.isRefreshToken(refreshToken)) {
                throw new RuntimeException("Invalid refresh token type");
            }
            
            String email = jwtUtil.extractUsername(refreshToken);
            User user = userRepository.findByEmail(email)
                    .orElseThrow(() -> new RuntimeException("User not found"));
            
            if (!jwtUtil.validateToken(refreshToken, user)) {
                throw new RuntimeException("Invalid refresh token");
            }
            
            String newAccessToken = jwtUtil.generateAccessToken(user, user.getId(), user.getRole().name(), user.getTravelAgentId());
            String newRefreshToken = jwtUtil.generateRefreshToken(user, user.getId());
            
            return AuthResponse.builder()
                    .accessToken(newAccessToken)
                    .refreshToken(newRefreshToken)
                    .userId(user.getId())
                    .email(user.getEmail())
                    .firstName(user.getFirstName())
                    .lastName(user.getLastName())
                    .role(user.getRole())
                    .travelAgentId(user.getTravelAgentId())
                    .build();
                    
        } catch (Exception e) {
            log.error("Error refreshing token: {}", e.getMessage());
            throw new RuntimeException("Failed to refresh token");
        }
    }

    private AuthResponse createAuthResponse(User user) {
        String accessToken = jwtUtil.generateAccessToken(user, user.getId(), user.getRole().name(), user.getTravelAgentId());
        String refreshToken = jwtUtil.generateRefreshToken(user, user.getId());
        
        return AuthResponse.builder()
                .accessToken(accessToken)
                .refreshToken(refreshToken)
                .userId(user.getId())
                .email(user.getEmail())
                .firstName(user.getFirstName())
                .lastName(user.getLastName())
                .role(user.getRole())
                .travelAgentId(user.getTravelAgentId())
                .build();
    }

    private UserResponse mapToUserResponse(User user) {
        return UserResponse.builder()
                .id(user.getId())
                .firstName(user.getFirstName())
                .lastName(user.getLastName())
                .email(user.getEmail())
                .phone(user.getPhone())
                .country(user.getCountry())
                .role(user.getRole())
                .enabled(user.getEnabled())
                .createdAt(user.getCreatedAt())
                .updatedAt(user.getUpdatedAt())
                .travelAgentId(user.getTravelAgentId())
                .build();
    }
}


