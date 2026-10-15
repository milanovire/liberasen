package com.booking.user_service.unit;

import com.booking.user_service.controller.UserController;
import com.booking.user_service.dto.UserResponse;
import com.booking.user_service.entity.Role;
import com.booking.user_service.service.UserService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Captor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.util.Arrays;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@ExtendWith(MockitoExtension.class)
@DisplayName("UserController Unit Tests")
class UserControllerTest {

    @Mock
    private UserService userService;

    @InjectMocks
    private UserController userController;

    private MockMvc mockMvc;
    private ObjectMapper objectMapper;

    private UserResponse userResponse;
    private List<UserResponse> userResponses;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.standaloneSetup(userController).build();
        objectMapper = new ObjectMapper();

        userResponse = UserResponse.builder()
                .id(1L)
                .firstName("John")
                .lastName("Doe")
                .email("john.doe@example.com")
                .phone("+1234567890")
                .role(Role.USER)
                .enabled(true)
                .build();

        userResponses = Arrays.asList(userResponse);
    }

    @Test
    @DisplayName("GET /api/users/profile - Should get current user profile successfully")
    void shouldGetCurrentUserProfileSuccessfully() throws Exception {
        when(userService.getUserById(1L)).thenReturn(userResponse);

        mockMvc.perform(get("/api/users/profile")
                        .requestAttr("userId", 1L))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(1L))
                .andExpect(jsonPath("$.email").value("john.doe@example.com"))
                .andExpect(jsonPath("$.firstName").value("John"))
                .andExpect(jsonPath("$.lastName").value("Doe"));

        verify(userService).getUserById(1L);
    }

    @Test
    @DisplayName("GET /api/users/{id} - Should get user by ID successfully")
    void shouldGetUserByIdSuccessfully() throws Exception {
        when(userService.getUserById(1L)).thenReturn(userResponse);

        mockMvc.perform(get("/api/users/1")
                        .requestAttr("userId", 1L)
                        .requestAttr("userRole", "ADMIN"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(1L))
                .andExpect(jsonPath("$.email").value("john.doe@example.com"));

        verify(userService).getUserById(1L);
    }

    @Test
    @DisplayName("GET /api/users - Should get all users successfully")
    void shouldGetAllUsersSuccessfully() throws Exception {
        when(userService.getAllUsers()).thenReturn(userResponses);

        mockMvc.perform(get("/api/users")
                        .requestAttr("userId", 1L)
                        .requestAttr("userRole", "ADMIN"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isArray())
                .andExpect(jsonPath("$[0].id").value(1L))
                .andExpect(jsonPath("$[0].email").value("john.doe@example.com"));

        verify(userService).getAllUsers();
    }

    @Test
    @DisplayName("GET /api/users/role/{role} - Should get users by role successfully")
    void shouldGetUsersByRoleSuccessfully() throws Exception {
        when(userService.getUsersByRole(Role.USER)).thenReturn(userResponses);

        mockMvc.perform(get("/api/users/role/USER")
                        .requestAttr("userId", 1L)
                        .requestAttr("userRole", "ADMIN"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isArray())
                .andExpect(jsonPath("$[0].role").value("USER"));

        verify(userService).getUsersByRole(Role.USER);
    }

    @Test
    @DisplayName("GET /api/users/travel-agent/{travelAgentId}/clients - Should get clients by travel agent successfully")
    void shouldGetClientsByTravelAgentSuccessfully() throws Exception {
        when(userService.getClientsByTravelAgent(1L)).thenReturn(userResponses);

        mockMvc.perform(get("/api/users/travel-agent/1/clients")
                        .requestAttr("userId", 1L)
                        .requestAttr("userRole", "TRAVEL_AGENT"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isArray())
                .andExpect(jsonPath("$[0].id").value(1L));

        verify(userService).getClientsByTravelAgent(1L);
    }

    @Test
    @DisplayName("GET /api/users/email/{email} - Should get user by email successfully")
    void shouldGetUserByEmailSuccessfully() throws Exception {
        when(userService.getUserByEmail("john.doe@example.com")).thenReturn(userResponse);

        mockMvc.perform(get("/api/users/email/john.doe@example.com")
                        .requestAttr("userId", 1L)
                        .requestAttr("userRole", "ADMIN"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("john.doe@example.com"));

        verify(userService).getUserByEmail("john.doe@example.com");
    }

    @Test
    @DisplayName("POST /api/users/travel-agent/register-client - Should register client by agent successfully")
    void shouldRegisterClientByAgentSuccessfully() throws Exception {
        when(userService.registerClientByAgent(any(), eq(1L))).thenReturn(userResponse);

        mockMvc.perform(post("/api/users/travel-agent/register-client")
                        .with(csrf())
                        .requestAttr("userId", 1L)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"firstName\":\"John\",\"lastName\":\"Doe\",\"email\":\"john.doe@example.com\",\"phone\":\"+1234567890\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("john.doe@example.com"));

        verify(userService).registerClientByAgent(any(), eq(1L));
    }

    @Test
    @DisplayName("PUT /api/users/{id}/role - Should update user role successfully")
    void shouldUpdateUserRoleSuccessfully() throws Exception {
        when(userService.updateUserRole(1L, Role.MANAGER)).thenReturn(userResponse);

        mockMvc.perform(put("/api/users/1/role")
                        .with(csrf())
                        .requestAttr("userId", 1L)
                        .requestAttr("userRole", "ADMIN")
                        .param("role", "MANAGER"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(1L));

        verify(userService).updateUserRole(1L, Role.MANAGER);
    }

    @Test
    @DisplayName("PUT /api/users/{id}/status - Should update user status successfully")
    void shouldUpdateUserStatusSuccessfully() throws Exception {
        when(userService.updateUserStatus(1L, false)).thenReturn(userResponse);

        mockMvc.perform(put("/api/users/1/status")
                        .with(csrf())
                        .requestAttr("userId", 1L)
                        .requestAttr("userRole", "ADMIN")
                        .param("enabled", "false"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(1L));

        verify(userService).updateUserStatus(1L, false);
    }

    @Captor
    private ArgumentCaptor<String> firstNameCaptor;

    @Test
    @DisplayName("PUT /api/users/profile - Should update user profile successfully")
    void shouldUpdateUserProfileSuccessfully() throws Exception {
        when(userService.updateUserProfile(eq(1L), anyString(), any(), any()))
                .thenReturn(userResponse);

        mockMvc.perform(put("/api/users/profile")
                        .with(csrf())
                        .requestAttr("userId", 1L)
                        .queryParam("firstName", "UpdatedJohn")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"firstName\":\"UpdatedJohn\",\"lastName\":\"UpdatedDoe\",\"phone\":\"+9876543210\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(1L));

        verify(userService).updateUserProfile(eq(1L), firstNameCaptor.capture(), any(), any());

        assertThat(firstNameCaptor.getValue()).isEqualTo("UpdatedJohn");
    }

    @Test
    @DisplayName("GET /api/users/stats/count-by-role/{role} - Should get user count by role successfully")
    void shouldGetUserCountByRoleSuccessfully() throws Exception {
        when(userService.getUserCountByRole(Role.USER)).thenReturn(5L);

        mockMvc.perform(get("/api/users/stats/count-by-role/USER")
                        .requestAttr("userId", 1L)
                        .requestAttr("userRole", "ADMIN"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").value(5L));

        verify(userService).getUserCountByRole(Role.USER);
    }

    @Test
    @DisplayName("GET /api/users/admin/stats - Should get admin statistics successfully")
    void shouldGetAdminStatisticsSuccessfully() throws Exception {
        when(userService.getUserCountByRole(Role.USER)).thenReturn(10L);
        when(userService.getUserCountByRole(Role.ADMIN)).thenReturn(2L);
        when(userService.getUserCountByRole(Role.MANAGER)).thenReturn(3L);
        when(userService.getUserCountByRole(Role.TRAVEL_AGENT)).thenReturn(5L);

        mockMvc.perform(get("/api/users/admin/stats")
                        .requestAttr("userId", 1L)
                        .requestAttr("userRole", "ADMIN"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(20L))
                .andExpect(jsonPath("$.users").value(10L))
                .andExpect(jsonPath("$.admins").value(2L))
                .andExpect(jsonPath("$.managers").value(3L))
                .andExpect(jsonPath("$.travelAgents").value(5L));

        verify(userService, times(4)).getUserCountByRole(any(Role.class));
    }
}

