package com.booking.user_service.integration;

import com.booking.user_service.dto.LoginRequest;
import com.booking.user_service.dto.RegisterRequest;
import com.booking.user_service.integration.support.BaseIntegrationTest;
import com.booking.user_service.repository.UserRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@DirtiesContext(classMode = DirtiesContext.ClassMode.AFTER_EACH_TEST_METHOD)
class AuthControllerTest extends BaseIntegrationTest {

	@Autowired
	private MockMvc mockMvc;

	@Autowired
	private ObjectMapper objectMapper;

	@Autowired
	private UserRepository userRepository;

	private RegisterRequest registerRequest;

	@BeforeEach
	void setUp() {
		registerRequest = RegisterRequest.builder()
				.firstName("John")
				.lastName("Doe")
				.email("john.doe@example.com")
				.phone("+1234567890")
				.password("StrongPass123")
				.build();
	}

	@AfterEach
	void cleanUp() {
		userRepository.deleteAll();
		userRepository.flush();
	}

	@Test
	@DisplayName("POST /api/auth/register — регистрация")
	void register() throws Exception {
		mockMvc.perform(post("/api/auth/register")
					.with(csrf())
					.contentType(MediaType.APPLICATION_JSON)
					.content(objectMapper.writeValueAsString(registerRequest)))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.userId").exists());
	}

	@Test
	@DisplayName("POST /api/auth/login — логин")
	void login() throws Exception {
		mockMvc.perform(post("/api/auth/register")
					.with(csrf())
					.contentType(MediaType.APPLICATION_JSON)
					.content(objectMapper.writeValueAsString(registerRequest)))
				.andExpect(status().isOk());

		LoginRequest loginRequest = LoginRequest.builder()
				.email("john.doe@example.com")
				.password("StrongPass123")
				.build();

		mockMvc.perform(post("/api/auth/login")
					.with(csrf())
					.contentType(MediaType.APPLICATION_JSON)
					.content(objectMapper.writeValueAsString(loginRequest)))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.accessToken").exists());
	}
}
