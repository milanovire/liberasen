package com.booking.user_service.integration;

import com.booking.user_service.dto.RegisterRequest;
import com.booking.user_service.entity.Role;
import com.booking.user_service.integration.support.BaseIntegrationTest;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@DirtiesContext(classMode = DirtiesContext.ClassMode.AFTER_EACH_TEST_METHOD)
@DisplayName("UserController Integration Tests")
class UserControllerTest extends BaseIntegrationTest {

	@Autowired
	private MockMvc mockMvc;

	@Autowired
	private ObjectMapper objectMapper;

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

	@Test
	@WithMockUser(roles = "ADMIN")
	@DisplayName("GET /api/users — список пользователей")
	void listUsers() throws Exception {
		mockMvc.perform(get("/api/users"))
				.andExpect(status().isOk());
	}

	@Test
	@WithMockUser(roles = "ADMIN")
	@DisplayName("PUT /api/users/{id}/role — обновляет роль пользователя")
	void updateRole() throws Exception {
		var registerResponse = mockMvc.perform(post("/api/auth/register")
					.with(csrf())
					.contentType(MediaType.APPLICATION_JSON)
					.content(objectMapper.writeValueAsString(registerRequest)))
				.andExpect(status().isOk())
				.andReturn();

		var json = objectMapper.readTree(registerResponse.getResponse().getContentAsString());
		long userId = json.get("userId").asLong();

		mockMvc.perform(put("/api/users/{id}/role", userId)
					.with(csrf())
					.param("role", Role.ADMIN.name()))
				.andExpect(status().isOk());
	}
}
