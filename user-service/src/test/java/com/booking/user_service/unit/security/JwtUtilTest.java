package com.booking.user_service.unit.security;

import com.booking.user_service.entity.Role;
import com.booking.user_service.entity.User;
import com.booking.user_service.security.JwtUtil;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import static org.assertj.core.api.Assertions.assertThat;

@ExtendWith(MockitoExtension.class)
class JwtUtilTest {

	private JwtUtil jwtUtil;
	private User testUser;

	@BeforeEach
	void setUp() {
		jwtUtil = new JwtUtil();
		ReflectionTestUtils.setField(jwtUtil, "secret", "mySecretKeyForTestingPurposesOnlyThisIsAVeryLongSecretKey123456");
		ReflectionTestUtils.setField(jwtUtil, "accessTokenExpiration", 86400000L);
		ReflectionTestUtils.setField(jwtUtil, "refreshTokenExpiration", 604800000L);

		testUser = User.builder()
				.id(1L)
				.firstName("John")
				.lastName("Doe")
				.email("john.doe@example.com")
				.phone("+1234567890")
				.password("password")
				.role(Role.USER)
				.enabled(true)
				.build();
	}

	@Nested
	class GenerateAccessTokenTests {
		@Test
		void tokenGeneratedContainsExpectedClaims() {
			String token = jwtUtil.generateAccessToken(testUser, testUser.getId(),
					testUser.getRole().name(), testUser.getTravelAgentId());

			assertThat(token).isNotNull().isNotEmpty();
			assertThat(jwtUtil.extractUsername(token)).isEqualTo("john.doe@example.com");
			assertThat(jwtUtil.extractUserId(token)).isEqualTo(1L);
			assertThat(jwtUtil.extractRole(token)).isEqualTo("USER");
			assertThat(jwtUtil.isAccessToken(token)).isTrue();
		}
	}

	@Nested
	class GenerateRefreshTokenTests {
		@Test
		void tokenGeneratedIsRefreshType() {
			String token = jwtUtil.generateRefreshToken(testUser, testUser.getId());

			assertThat(token).isNotNull().isNotEmpty();
			assertThat(jwtUtil.extractUsername(token)).isEqualTo("john.doe@example.com");
			assertThat(jwtUtil.isRefreshToken(token)).isTrue();
		}
	}

	@Nested
	class ExtractUsernameTests {
		@Test
		void returnsCorrectUsername() {
			String token = jwtUtil.generateAccessToken(testUser, testUser.getId(),
					testUser.getRole().name(), testUser.getTravelAgentId());
			assertThat(jwtUtil.extractUsername(token)).isEqualTo("john.doe@example.com");
		}
	}

	@Nested
	class ExtractUserIdTests {
		@Test
		void returnsCorrectId() {
			String token = jwtUtil.generateAccessToken(testUser, testUser.getId(),
					testUser.getRole().name(), testUser.getTravelAgentId());
			assertThat(jwtUtil.extractUserId(token)).isEqualTo(1L);
		}
	}

	@Nested
	class ExtractRoleTests {
		@Test
		void returnsCorrectRole() {
			String token = jwtUtil.generateAccessToken(testUser, testUser.getId(),
					testUser.getRole().name(), testUser.getTravelAgentId());
			assertThat(jwtUtil.extractRole(token)).isEqualTo("USER");
		}
	}

	@Nested
	class ValidateTokenTests {
		@Test
		void validTokenAndUserMatchReturnsTrue() {
			String token = jwtUtil.generateAccessToken(testUser, testUser.getId(),
					testUser.getRole().name(), testUser.getTravelAgentId());
			assertThat(jwtUtil.validateToken(token, testUser)).isTrue();
		}

		@Test
		void userMismatchReturnsFalse() {
			String token = jwtUtil.generateAccessToken(testUser, testUser.getId(), testUser.getRole().name(), testUser.getTravelAgentId());
			User differentUser = User.builder().id(2L).email("different@example.com").build();
			assertThat(jwtUtil.validateToken(token, differentUser)).isFalse();
		}
	}

	@Nested
	class IsTokenValidTests {
		@Test
		void returnsTrueForValidToken() {
			String token = jwtUtil.generateAccessToken(testUser, testUser.getId(), testUser.getRole().name(), testUser.getTravelAgentId());
			assertThat(jwtUtil.isTokenValid(token)).isTrue();
		}

		@Test
		void returnsFalseForInvalidToken() {
			String invalidToken = "invalid.token.here";
			assertThat(jwtUtil.isTokenValid(invalidToken)).isFalse();
		}
	}

	@Nested
	class TokenTypeHelpersTests {
		@Test
		void identifiesAccessVsRefresh() {
			String access = jwtUtil.generateAccessToken(testUser, testUser.getId(), testUser.getRole().name(), testUser.getTravelAgentId());
			String refresh = jwtUtil.generateRefreshToken(testUser, testUser.getId());
			assertThat(jwtUtil.isAccessToken(access)).isTrue();
			assertThat(jwtUtil.isRefreshToken(access)).isFalse();
			assertThat(jwtUtil.isRefreshToken(refresh)).isTrue();
			assertThat(jwtUtil.isAccessToken(refresh)).isFalse();
		}
	}

	@Nested
	class ExtractTravelAgentIdTests {
		@Test
		void returnsTravelAgentIdWhenPresent() {
			User agentUser = User.builder()
					.id(1L)
					.email("agent@example.com")
					.role(Role.TRAVEL_AGENT)
					.travelAgentId(100L)
					.build();
			String token = jwtUtil.generateAccessToken(agentUser, agentUser.getId(), agentUser.getRole().name(), agentUser.getTravelAgentId());
			assertThat(jwtUtil.extractTravelAgentId(token)).isEqualTo(100L);
		}
	}
}
