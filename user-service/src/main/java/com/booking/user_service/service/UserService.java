package com.booking.user_service.service;

import com.booking.user_service.dto.AuthResponse;
import com.booking.user_service.dto.LoginRequest;
import com.booking.user_service.dto.RegisterRequest;
import com.booking.user_service.dto.RegisterStaffRequest;
import com.booking.user_service.dto.UserResponse;
import com.booking.user_service.entity.Role;
import com.booking.user_service.entity.User;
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
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class UserService {

    private static final String SUPER_ADMIN_EMAIL = "admin@liberasen.com";
    private static final String STAFF_EMAIL_DOMAIN = "@liberasen.com";
    private static final List<Role> STAFF_ROLES = List.of(Role.MANAGER, Role.ADMIN);
    private static final Pattern PHONE_PATTERN = Pattern.compile("^\\+[0-9]{1,15}$");

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;
    private final AuthenticationManager authenticationManager;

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
            return createAuthResponse(user);

        } catch (AuthenticationException e) {
            log.error("Authentication failed for user: {}", request.getEmail());
            throw new BadCredentialsException("Invalid email or password");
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

    public UserResponse createStaffAccount(RegisterStaffRequest request) {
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
            throw new IllegalArgumentException("Role must be MANAGER or ADMIN");
        }
        if (!STAFF_ROLES.contains(role)) {
            throw new IllegalArgumentException("Role must be MANAGER or ADMIN");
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
        log.info("Staff account created with ID: {} and role: {}", savedUser.getId(), role);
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
        
        log.info("Client registered successfully by agent: {} with ID: {}", request.getEmail(), savedUser.getId());
        return mapToUserResponse(savedUser);
    }

    public UserResponse updateUserRole(Long userId, Role newRole) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        if (user.getRole() == Role.ADMIN) {
            throw new IllegalArgumentException("Administrator accounts cannot have their role changed");
        }

        if (user.getEmail() == null
                || !user.getEmail().toLowerCase().endsWith(STAFF_EMAIL_DOMAIN)) {
            throw new IllegalArgumentException("Only " + STAFF_EMAIL_DOMAIN + " accounts can be assigned a staff role");
        }

        user.setRole(newRole);
        User updatedUser = userRepository.save(user);
        
        log.info("User role updated for user ID: {} to role: {}", userId, newRole);
        return mapToUserResponse(updatedUser);
    }

    public UserResponse updateUserStatus(Long userId, Boolean enabled) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        
        user.setEnabled(enabled);
        User updatedUser = userRepository.save(user);
        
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


