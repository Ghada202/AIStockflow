package com.stockflow.integration;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;

import org.testcontainers.containers.PostgreSQLContainer;

import java.time.Duration;
import java.util.Map;
import java.util.UUID;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
public abstract class AbstractIntegrationTest {

    // Keep the existing image by default. An alternative official PostgreSQL
    // image can be selected for local Docker diagnostics.
    private static final String POSTGRES_IMAGE =
            System.getenv().getOrDefault(
                    "STOCKFLOW_TEST_POSTGRES_IMAGE",
                    "postgres:17-alpine"
            );

    // One isolated database per test JVM, shared by the inheriting test classes.
    protected static final PostgreSQLContainer<?> postgres =
            new PostgreSQLContainer<>(POSTGRES_IMAGE)
                    .withDatabaseName("stockflow_test")
                    .withUsername("test")
                    .withPassword("test")
                    .withStartupTimeout(Duration.ofMinutes(3));

    static {
        postgres.start();
    }

    @DynamicPropertySource
    static void configureDatabase(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", postgres::getJdbcUrl);
        registry.add("spring.datasource.username", postgres::getUsername);
        registry.add("spring.datasource.password", postgres::getPassword);

        registry.add("spring.flyway.url", postgres::getJdbcUrl);
        registry.add("spring.flyway.user", postgres::getUsername);
        registry.add("spring.flyway.password", postgres::getPassword);
    }

    @Autowired
    protected MockMvc mockMvc;

    @Autowired
    protected ObjectMapper objectMapper;

    protected String loginAsAdmin() throws Exception {
        return login(
                "admin@test.stockflow.tn",
                "TestAdmin123!"
        );
    }

    protected String login(String email, String password) throws Exception {
        String body = objectMapper.writeValueAsString(
                Map.of(
                        "email", email,
                        "password", password
                )
        );

        String response = mockMvc.perform(
                        post("/api/auth/login")
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(body)
                )
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString();

        return objectMapper.readTree(response)
                .get("accessToken")
                .asText();
    }

    protected String bearer(String token) {
        return "Bearer " + token;
    }

    protected String uniqueName(String prefix) {
        return prefix + "-" + UUID.randomUUID();
    }

    protected Long createCategory(String token) throws Exception {
        String body = objectMapper.writeValueAsString(
                Map.of(
                        "name", uniqueName("Category"),
                        "description", "Integration test category"
                )
        );

        String response = mockMvc.perform(
                        post("/api/categories")
                                .header("Authorization", bearer(token))
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(body)
                )
                .andExpect(status().isCreated())
                .andReturn()
                .getResponse()
                .getContentAsString();

        return objectMapper.readTree(response)
                .get("id")
                .asLong();
    }

    protected Long createProduct(String token) throws Exception {
        Long categoryId = createCategory(token);

        String body = objectMapper.writeValueAsString(
                Map.of(
                        "sku", uniqueName("PRD"),
                        "name", "Integration Test Product",
                        "purchasePrice", 25.000,
                        "sellingPrice", 39.900,
                        "minStock", 5,
                        "categoryId", categoryId
                )
        );

        String response = mockMvc.perform(
                        post("/api/products")
                                .header("Authorization", bearer(token))
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(body)
                )
                .andExpect(status().isCreated())
                .andReturn()
                .getResponse()
                .getContentAsString();

        return objectMapper.readTree(response)
                .get("id")
                .asLong();
    }

    protected JsonNode createMovement(
            String token,
            Long productId,
            String type,
            int quantity,
            String reason) throws Exception {

        String body = objectMapper.writeValueAsString(
                Map.of(
                        "productId", productId,
                        "type", type,
                        "quantity", quantity,
                        "reason", reason
                )
        );

        String response = mockMvc.perform(
                        post("/api/movements")
                                .header("Authorization", bearer(token))
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(body)
                )
                .andExpect(status().isCreated())
                .andReturn()
                .getResponse()
                .getContentAsString();

        return objectMapper.readTree(response);
    }
}
