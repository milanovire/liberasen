package com.booking.user_service.integration.support;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.kafka.annotation.EnableKafka;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.boot.test.context.TestConfiguration;
import org.testcontainers.containers.KafkaContainer;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.utility.DockerImageName;

import java.util.concurrent.CountDownLatch;

@Testcontainers
@Import(BaseIntegrationTest.KafkaTestConfig.class)
public abstract class BaseIntegrationTest {

	@Container
	protected static final PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:17.4")
			.withDatabaseName("testdb")
			.withUsername("test")
			.withPassword("test");

	@Container
	protected static final KafkaContainer kafka = new KafkaContainer(DockerImageName.parse("confluentinc/cp-kafka:7.6.1"));

	@DynamicPropertySource
	static void registerDataSourceProperties(DynamicPropertyRegistry registry) {
		registry.add("spring.datasource.url", postgres::getJdbcUrl);
		registry.add("spring.datasource.username", postgres::getUsername);
		registry.add("spring.datasource.password", postgres::getPassword);
		registry.add("spring.jpa.hibernate.ddl-auto", () -> "update");
		registry.add("spring.kafka.bootstrap-servers", kafka::getBootstrapServers);
	}

	@TestConfiguration
	@EnableKafka
	static class KafkaTestConfig {
		@Bean
		TestKafkaConsumer testKafkaConsumer() {
			return new TestKafkaConsumer();
		}
	}

	public static class TestKafkaConsumer {
		public final CountDownLatch latch = new CountDownLatch(1);
		public volatile String receivedMessage;

		@KafkaListener(topics = "test-topic", groupId = "test-group")
		public void listen(String message) {
			this.receivedMessage = message;
			latch.countDown();
		}
	}
}

