package com.booking.user_service.service;

import com.booking.user_service.dto.AuthResponse;
import com.booking.user_service.dto.ForgotPasswordRequest;
import com.booking.user_service.dto.LoginRequest;
import com.booking.user_service.dto.RegisterRequest;
import com.booking.user_service.dto.RegisterStaffRequest;
import com.booking.user_service.dto.ResetPasswordRequest;
import com.booking.user_service.dto.UserResponse;
import com.booking.user_service.entity.PasswordResetCode;
import com.booking.user_service.entity.Role;
import com.booking.user_service.entity.User;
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

            sendResetCodeEmail(user, code);
        });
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

    private void sendResetCodeEmail(User user, String code) {
        try {
            Map<String, Object> payload = new HashMap<>();
            payload.put("userId", user.getId());
            payload.put("userEmail", user.getEmail());
            payload.put("userFirstName", user.getFirstName());
            payload.put("userLastName", user.getLastName());
            payload.put("type", "PASSWORD_RESET");
            payload.put("subject", "Your Liberasen password reset code");
            payload.put("content", "Your password reset code is: " + code
                    + ". It expires in " + RESET_CODE_TTL_MINUTES + " minutes."
                    + " If you did not request this, you can ignore this email.");

            restTemplate.postForEntity(notificationServiceUrl + "/api/notifications", payload, String.class);
            log.info("Password reset code email sent to: {}", user.getEmail());
        } catch (Exception e) {
            log.error("Failed to send password reset code email to: {}", user.getEmail(), e);
        }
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
        return userRepository.findByTravelAgentId(travelAgentId).stream()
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

        User user = User.builder()
                .firstName(request.getFirstName())
                .lastName(request.getLastName())
                .email(request.getEmail())
                .phone(request.getPhone())
                .password(passwordEncoder.encode(request.getPassword()))
                .role(Role.USER)
                .enabled(true)
                .travelAgentId(request.getTravelAgentId() != null ? request.getTravelAgentId() : agentId)
                .build();
        
        User savedUser = userRepository.save(user);
        auditService.recordByActorId(agentId, "CLIENT_REGISTERED", "USER", savedUser.getId(),
                "Registered client " + savedUser.getEmail() + " for agent " + agentId);

        log.info("Client registered successfully by agent: {} with ID: {}", request.getEmail(), savedUser.getId());
        return mapToUserResponse(savedUser);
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
                .role(user.getRole())
                .enabled(user.getEnabled())
                .createdAt(user.getCreatedAt())
                .updatedAt(user.getUpdatedAt())
                .travelAgentId(user.getTravelAgentId())
                .build();
    }
}


