package com.booking.user_service.integration;

import com.booking.user_service.dto.AuthResponse;
import com.booking.user_service.dto.LoginRequest;
import com.booking.user_service.dto.RegisterRequest;
import com.booking.user_service.dto.UserResponse;
import com.booking.user_service.entity.Role;
import com.booking.user_service.repository.UserRepository;
import com.booking.user_service.service.UserService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.testcontainers.containers.KafkaContainer;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.utility.DockerImageName;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@Testcontainers
@DisplayName("UserService Integration Tests")
class UserServiceIntegrationTest {

    @Autowired
    private UserService userService;

    @Container
    static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:17.4")
            .withDatabaseName("testdb")
            .withUsername("test")
            .withPassword("test");

    @Container
    static KafkaContainer kafka = new KafkaContainer(DockerImageName.parse("confluentinc/cp-kafka:7.6.1"));

    @DynamicPropertySource
    static void properties(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", postgres::getJdbcUrl);
        registry.add("spring.datasource.username", postgres::getUsername);
        registry.add("spring.datasource.password", postgres::getPassword);
        registry.add("spring.jpa.hibernate.ddl-auto", () -> "create-drop");
        registry.add("spring.kafka.bootstrap-servers", kafka::getBootstrapServers);
        registry.add("spring.data.redis.host", () -> "localhost");
        registry.add("spring.data.redis.port", () -> "6379");
    }

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    private RegisterRequest registerRequest;
    private LoginRequest loginRequest;

    @BeforeEach
    void setUp() {
        userRepository.deleteAll();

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
    @DisplayName("POST /api/auth/register - Should register user successfully")
    void shouldRegisterUserSuccessfully() throws Exception {
        mockMvc.perform(post("/api/auth/register")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(registerRequest)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("john.doe@example.com"))
                .andExpect(jsonPath("$.accessToken").exists())
                .andExpect(jsonPath("$.refreshToken").exists());

        List<com.booking.user_service.entity.User> users = userRepository.findAll();
        assertThat(users).hasSize(1);
        assertThat(users.get(0).getEmail()).isEqualTo("john.doe@example.com");
        assertThat(users.get(0).getFirstName()).isEqualTo("John");
        assertThat(users.get(0).getRole()).isEqualTo(Role.USER);
    }

    @Test
    @DisplayName("POST /api/auth/login - Should login user successfully")
    void shouldLoginUserSuccessfully() throws Exception {
        mockMvc.perform(post("/api/auth/register")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(registerRequest)))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/auth/login")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(loginRequest)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("john.doe@example.com"))
                .andExpect(jsonPath("$.accessToken").exists())
                .andExpect(jsonPath("$.refreshToken").exists());
    }

    @Test
    @DisplayName("POST /api/auth/refresh - Should refresh token successfully")
    void shouldRefreshTokenSuccessfully() throws Exception {
        String responseBody = mockMvc.perform(post("/api/auth/register")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(registerRequest)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();

        AuthResponse authResponse = objectMapper.readValue(responseBody, AuthResponse.class);

        mockMvc.perform(post("/api/auth/refresh")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(authResponse.getRefreshToken()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accessToken").exists())
                .andExpect(jsonPath("$.refreshToken").exists());
    }

    @Test
    @DisplayName("GET /api/users/profile - Should get current user profile successfully")
    void shouldGetCurrentUserProfileSuccessfully() throws Exception {
        String responseBody = mockMvc.perform(post("/api/auth/register")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(registerRequest)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();

        AuthResponse authResponse = objectMapper.readValue(responseBody, AuthResponse.class);

        mockMvc.perform(get("/api/users/profile")
                        .header("Authorization", "Bearer " + authResponse.getAccessToken())
                        .requestAttr("userId", 1L))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("john.doe@example.com"))
                .andExpect(jsonPath("$.firstName").value("John"))
                .andExpect(jsonPath("$.lastName").value("Doe"));
    }

    @Test
    @DisplayName("GET /api/users - Should get all users successfully")
    void shouldGetAllUsersSuccessfully() throws Exception {
        mockMvc.perform(post("/api/auth/register")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(registerRequest)))
                .andExpect(status().isOk());
        var user = userRepository.findByEmail(registerRequest.getEmail()).orElseThrow();
        user.setRole(Role.ADMIN);
        userRepository.save(user);

        String loginResponse = mockMvc.perform(post("/api/auth/login")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(loginRequest)))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString();

        AuthResponse adminAuth = objectMapper.readValue(loginResponse, AuthResponse.class);

        mockMvc.perform(get("/api/users")
                        .header("Authorization", "Bearer " + adminAuth.getAccessToken()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isArray())
                .andExpect(jsonPath("$[0].email").value("john.doe@example.com"));
    }


    @Test
    @DisplayName("GET /api/users/{id} - Should get user by ID successfully")
    void shouldGetUserByIdSuccessfully() throws Exception {
        String registerResponse = mockMvc.perform(post("/api/auth/register")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(registerRequest)))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString();

        AuthResponse registerAuth = objectMapper.readValue(registerResponse, AuthResponse.class);

        var user = userRepository.findById(registerAuth.getUserId()).orElseThrow();
        user.setRole(Role.ADMIN);
        userRepository.save(user);

        LoginRequest loginRequest = new LoginRequest(registerRequest.getEmail(), registerRequest.getPassword());

        String loginResponse = mockMvc.perform(post("/api/auth/login")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(loginRequest)))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString();

        AuthResponse adminAuth = objectMapper.readValue(loginResponse, AuthResponse.class);

        mockMvc.perform(get("/api/users/" + user.getId())
                        .header("Authorization", "Bearer " + adminAuth.getAccessToken()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(user.getId()))
                .andExpect(jsonPath("$.email").value("john.doe@example.com"));
    }


    @Test
    @DisplayName("GET /api/users/role/{role} - Should get users by role successfully")
    void shouldGetUsersByRoleSuccessfully() throws Exception {
        mockMvc.perform(post("/api/auth/register")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(registerRequest)))
                .andExpect(status().isOk());

        var adminUser = userRepository.findByEmail(registerRequest.getEmail()).orElseThrow();
        adminUser.setRole(Role.ADMIN);
        userRepository.save(adminUser);

        String loginResponse = mockMvc.perform(post("/api/auth/login")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(loginRequest)))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString();

        AuthResponse adminAuth = objectMapper.readValue(loginResponse, AuthResponse.class);

        RegisterRequest secondUser = RegisterRequest.builder()
                .firstName("Alice")
                .lastName("Smith")
                .email("alice.smith@example.com")
                .phone("+1111111111")
                .password("password123")
                .build();

        mockMvc.perform(post("/api/auth/register")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(secondUser)))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/users/role/USER")
                        .header("Authorization", "Bearer " + adminAuth.getAccessToken()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isArray())
                .andExpect(jsonPath("$[0].role").value("USER"));
    }

    @Test
    @DisplayName("GET /api/users/email/{email} - Should get user by email successfully")
    void shouldGetUserByEmailSuccessfully() throws Exception {
        mockMvc.perform(post("/api/auth/register")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(registerRequest)))
                .andExpect(status().isOk());

        var user = userRepository.findByEmail(registerRequest.getEmail()).orElseThrow();
        user.setRole(Role.ADMIN);
        userRepository.save(user);

        String loginResponse = mockMvc.perform(post("/api/auth/login")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(loginRequest)))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString();

        AuthResponse adminAuth = objectMapper.readValue(loginResponse, AuthResponse.class);

        mockMvc.perform(get("/api/users/email/" + registerRequest.getEmail())
                        .header("Authorization", "Bearer " + adminAuth.getAccessToken()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("john.doe@example.com"));
    }

    @Test
    @DisplayName("PUT /api/users/{id}/role - Should update user role successfully")
    void shouldUpdateUserRoleSuccessfully() throws Exception {
        mockMvc.perform(post("/api/auth/register")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(registerRequest)))
                .andExpect(status().isOk());

        var user = userRepository.findByEmail(registerRequest.getEmail()).orElseThrow();
        user.setRole(Role.ADMIN);
        userRepository.save(user);

        String loginResponse = mockMvc.perform(post("/api/auth/login")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(loginRequest)))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString();

        AuthResponse adminAuth = objectMapper.readValue(loginResponse, AuthResponse.class);

        mockMvc.perform(put("/api/users/" + user.getId() + "/role")
                        .with(csrf())
                        .header("Authorization", "Bearer " + adminAuth.getAccessToken())
                        .param("role", "MANAGER"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("MANAGER"));

        var updatedUser = userRepository.findById(user.getId()).orElseThrow();
        assertThat(updatedUser.getRole()).isEqualTo(Role.MANAGER);
    }


    @Test
    @DisplayName("PUT /api/users/{id}/status - Should update user status successfully")
    void shouldUpdateUserStatusSuccessfully() throws Exception {
        mockMvc.perform(post("/api/auth/register")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(registerRequest)))
                .andExpect(status().isOk());

        var user = userRepository.findByEmail(registerRequest.getEmail()).orElseThrow();
        user.setRole(Role.ADMIN);
        userRepository.save(user);

        String loginResponse = mockMvc.perform(post("/api/auth/login")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(loginRequest)))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString();

        AuthResponse adminAuth = objectMapper.readValue(loginResponse, AuthResponse.class);

        mockMvc.perform(put("/api/users/" + user.getId() + "/status")
                        .with(csrf())
                        .header("Authorization", "Bearer " + adminAuth.getAccessToken())
                        .param("enabled", "false"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.enabled").value(false));

        com.booking.user_service.entity.User updated = userRepository.findById(user.getId()).orElse(null);
        assertThat(updated).isNotNull();
        assertThat(updated.isEnabled()).isFalse();
    }


    @Test
    @DisplayName("PUT /api/users/profile - Should update user profile successfully")
    void shouldUpdateUserProfileSuccessfully() throws Exception {
        String responseBody = mockMvc.perform(post("/api/auth/register")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(registerRequest)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();

        AuthResponse authResponse = objectMapper.readValue(responseBody, AuthResponse.class);

        mockMvc.perform(put("/api/users/profile")
                        .with(csrf())
                        .header("Authorization", "Bearer " + authResponse.getAccessToken())
                        .requestAttr("userId", 1L)
                        .param("firstName", "UpdatedJohn")
                        .param("lastName", "UpdatedDoe")
                        .param("phone", "+9876543210"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.firstName").value("UpdatedJohn"))
                .andExpect(jsonPath("$.lastName").value("UpdatedDoe"));


        com.booking.user_service.entity.User user = userRepository.findByEmail(registerRequest.getEmail()).orElse(null);
        assertThat(user).isNotNull();
        assertThat(user.getFirstName()).isEqualTo("UpdatedJohn");
        assertThat(user.getLastName()).isEqualTo("UpdatedDoe");
    }


    @WithMockUser(roles = "ADMIN")
    @Test
    @DisplayName("GET /api/users/stats/count-by-role/{role} - Should get user count by role")
    void shouldGetUserCountByRole() throws Exception {
        mockMvc.perform(post("/api/auth/register")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(registerRequest)))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/users/stats/count-by-role/USER"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").value(1));
    }


    @WithMockUser(roles = "ADMIN")
    @Test
    @DisplayName("GET /api/users/admin/stats - Should get admin statistics")
    void shouldGetAdminStatistics() throws Exception {
        mockMvc.perform(post("/api/auth/register")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(registerRequest)))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/users/admin/stats")
                        .requestAttr("userId", 1L)
                        .requestAttr("userRole", "ADMIN"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").exists())
                .andExpect(jsonPath("$.users").exists())
                .andExpect(jsonPath("$.admins").exists())
                .andExpect(jsonPath("$.managers").exists())
                .andExpect(jsonPath("$.travelAgents").exists());
    }
}

