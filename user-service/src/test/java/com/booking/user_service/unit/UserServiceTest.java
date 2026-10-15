package com.booking.user_service.unit;

import com.booking.user_service.dto.AuthResponse;
import com.booking.user_service.dto.LoginRequest;
import com.booking.user_service.dto.RegisterRequest;
import com.booking.user_service.dto.UserResponse;
import com.booking.user_service.entity.Role;
import com.booking.user_service.entity.User;
import com.booking.user_service.repository.UserRepository;
import com.booking.user_service.security.JwtUtil;
import com.booking.user_service.service.UserService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Arrays;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class UserServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private JwtUtil jwtUtil;

    @Mock
    private AuthenticationManager authenticationManager;

    @InjectMocks
    private UserService userService;

    private User testUser;
    private RegisterRequest registerRequest;
    private LoginRequest loginRequest;

    @BeforeEach
    void setUp() {
        testUser = User.builder()
                .id(1L)
                .firstName("John")
                .lastName("Doe")
                .email("john.doe@example.com")
                .phone("+1234567890")
                .password("encodedPassword")
                .role(Role.USER)
                .enabled(true)
                .build();

        registerRequest = RegisterRequest.builder()
                .firstName("John")
                .lastName("Doe")
                .email("john.doe@example.com")
                .phone("+1234567890")
                .password("password123")
                .build();

        loginRequest = LoginRequest.builder()
                .email("john.doe@example.com")
                .password("password123")
                .build();
    }

    @Test
    void shouldCreateUserResponse() {
        when(userRepository.existsByEmail(anyString())).thenReturn(false);
        when(passwordEncoder.encode(anyString())).thenReturn("encodedPassword");
        when(userRepository.save(any(User.class))).thenReturn(testUser);
        when(jwtUtil.generateAccessToken(any(), anyLong(), anyString(), any())).thenReturn("accessToken");
        when(jwtUtil.generateRefreshToken(any(), anyLong())).thenReturn("refreshToken");

        AuthResponse response = userService.register(registerRequest);

        assertNotNull(response);
        assertEquals("john.doe@example.com", response.getEmail());
        assertEquals("accessToken", response.getAccessToken());
        assertEquals("refreshToken", response.getRefreshToken());
        verify(userRepository).save(any(User.class));
    }

    @Test
    void throwExceptionWhenEmailExist() {
        when(userRepository.existsByEmail(anyString())).thenReturn(true);

        assertThrows(IllegalArgumentException.class, () -> userService.register(registerRequest));
        verify(userRepository, never()).save(any(User.class));
    }

    @Test
    void loginReturnAuthResponse() {
        Authentication authentication = mock(Authentication.class);
        when(authenticationManager.authenticate(any(UsernamePasswordAuthenticationToken.class))).thenReturn(authentication);
        when(userRepository.findByEmail(anyString())).thenReturn(Optional.of(testUser));
        when(jwtUtil.generateAccessToken(any(), anyLong(), anyString(), any())).thenReturn("accessToken");
        when(jwtUtil.generateRefreshToken(any(), anyLong())).thenReturn("refreshToken");

        AuthResponse response = userService.login(loginRequest);

        assertNotNull(response);
        assertEquals("john.doe@example.com", response.getEmail());
        assertEquals("accessToken", response.getAccessToken());
        verify(authenticationManager).authenticate(any(UsernamePasswordAuthenticationToken.class));
    }

    @Test
    void throwExceptionalWhenInvalidCred() {
        when(authenticationManager.authenticate(any(UsernamePasswordAuthenticationToken.class)))
                .thenThrow(new BadCredentialsException("Invalid credentials"));

        assertThrows(BadCredentialsException.class, () -> userService.login(loginRequest));
    }

    @Test
    void returnUserWhenUserExist() {
        when(userRepository.findById(anyLong())).thenReturn(Optional.of(testUser));

        UserResponse response = userService.getUserById(1L);

        assertNotNull(response);
        assertEquals("john.doe@example.com", response.getEmail());
        assertEquals("John", response.getFirstName());
        verify(userRepository).findById(1L);
    }

    @Test
    public void whenUserNotFoundGetUserById(){
        when(userRepository.findById(anyLong())).thenReturn(Optional.empty());

        assertThrows(IllegalArgumentException.class, () -> userService.getUserById(1L));
    }

    @Test
    void getUserByEmailIfExist() {
        when(userRepository.findByEmail(anyString())).thenReturn(Optional.of(testUser));

        UserResponse response = userService.getUserByEmail("john.doe@example.com");

        assertNotNull(response);
        assertEquals("john.doe@example.com", response.getEmail());
        verify(userRepository).findByEmail("john.doe@example.com");
    }

    @Test
    void getAllUsers() {
        List<User> users = Arrays.asList(testUser);
        when(userRepository.findAll()).thenReturn(users);

        List<UserResponse> responses = userService.getAllUsers();

        assertNotNull(responses);
        assertEquals(1, responses.size());
        verify(userRepository).findAll();
    }

    @Test
    void getUsersRole() {
        List<User> users = Arrays.asList(testUser);
        when(userRepository.findByRole(any(Role.class))).thenReturn(users);

        List<UserResponse> responses = userService.getUsersByRole(Role.USER);

        assertNotNull(responses);
        assertEquals(1, responses.size());
        verify(userRepository).findByRole(Role.USER);
    }

    @Test
    void updateRole() {
        when(userRepository.findById(anyLong())).thenReturn(Optional.of(testUser));
        when(userRepository.save(any(User.class))).thenReturn(testUser);

        UserResponse response = userService.updateUserRole(1L, Role.ADMIN);

        assertNotNull(response);
        verify(userRepository).save(any(User.class));
    }

    @Test
    void updateUserStatus() {
        when(userRepository.findById(anyLong())).thenReturn(Optional.of(testUser));
        when(userRepository.save(any(User.class))).thenReturn(testUser);

        UserResponse response = userService.updateUserStatus(1L, false);

        assertNotNull(response);
        verify(userRepository).save(any(User.class));
    }

    @Test
    void updateUserProfile() {
        when(userRepository.findById(anyLong())).thenReturn(Optional.of(testUser));
        when(userRepository.save(any(User.class))).thenReturn(testUser);

        UserResponse response = userService.updateUserProfile(1L, "UpdatedName", "UpdatedLastName", "+111111111");

        assertNotNull(response);
        verify(userRepository).save(any(User.class));
    }

    @Test
    void getUserCountByRoleReturnCount() {
        when(userRepository.countByRole(any(Role.class))).thenReturn(5L);

        Long count = userService.getUserCountByRole(Role.USER);

        assertEquals(5L, count);
        verify(userRepository).countByRole(Role.USER);
    }

    @Test
    void returnNewTokenWhenInvalidTefreshToken() {
        String refreshToken = "validRefreshToken";
        when(jwtUtil.isRefreshToken(anyString())).thenReturn(true);
        when(jwtUtil.extractUsername(anyString())).thenReturn("john.doe@example.com");
        when(userRepository.findByEmail(anyString())).thenReturn(Optional.of(testUser));
        when(jwtUtil.validateToken(anyString(), any(User.class))).thenReturn(true);
        when(jwtUtil.generateAccessToken(any(), anyLong(), anyString(), any())).thenReturn("newAccessToken");
        when(jwtUtil.generateRefreshToken(any(), anyLong())).thenReturn("newRefreshToken");

        AuthResponse response = userService.refreshToken(refreshToken);

        assertNotNull(response);
        assertEquals("newAccessToken", response.getAccessToken());
        assertEquals("newRefreshToken", response.getRefreshToken());
    }

    @Test
    void exceptionWhenInvalidTokenType() {
        String refreshToken = "invalidRefreshToken";
        when(jwtUtil.isRefreshToken(anyString())).thenReturn(false);

        assertThrows(RuntimeException.class, () -> userService.refreshToken(refreshToken));
    }
}