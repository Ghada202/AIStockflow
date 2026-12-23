package com.stockflow.integration;

import com.stockflow.StockApplication;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestInstance;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.http.MediaType;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import java.util.Map;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(classes = StockApplication.class)
@AutoConfigureMockMvc
@Testcontainers
@TestInstance(TestInstance.Lifecycle.PER_CLASS)
class WarehouseIT {
    private static final String BASE = "/api/warehouses";
    private static final String PASSWORD = "StockFlow-Test-2026!";

    @Container
    static final PostgreSQLContainer<?> POSTGRES =
            new PostgreSQLContainer<>("postgres:17-alpine")
                    .withDatabaseName("stockflow_it")
                    .withUsername("stockflow_test")
                    .withPassword("stockflow_test");

    @DynamicPropertySource
    static void properties(DynamicPropertyRegistry registry) {

        // Ensure PostgreSQL is running before Spring resolves
        // the datasource URL and mapped port.
        if (!POSTGRES.isRunning()) {
            POSTGRES.start();
        }

        registry.add(
                "spring.datasource.url",
                POSTGRES::getJdbcUrl
        );

        registry.add(
                "spring.datasource.username",
                POSTGRES::getUsername
        );

        registry.add(
                "spring.datasource.password",
                POSTGRES::getPassword
        );

        registry.add("spring.flyway.url", POSTGRES::getJdbcUrl);
        registry.add("spring.flyway.user", POSTGRES::getUsername);
        registry.add("spring.flyway.password", POSTGRES::getPassword);

        registry.add("spring.flyway.enabled", () -> true);
        registry.add("spring.flyway.validate-on-migrate", () -> true);

        registry.add(
                "spring.jpa.hibernate.ddl-auto",
                () -> "validate"
        );

        registry.add(
                "application.security.jwt.secret-key",
                () -> "c3RvY2tmbG93LWludGVncmF0aW9uLXRlc3Qtc2VjcmV0LWtleS0yMDI2"
        );

        registry.add(
                "application.security.jwt.expiration",
                () -> 3600000
        );
    }

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;
    @Autowired JdbcTemplate jdbc;
    @Autowired PasswordEncoder encoder;
    private String admin, manager, employee;

    @BeforeAll
    void prepareUsers() throws Exception {
        assertEquals("stockflow_it", jdbc.queryForObject("select current_database()", String.class));
        admin = createUserAndLogin("ADMIN");
        manager = createUserAndLogin("MANAGER");
        employee = createUserAndLogin("EMPLOYEE");
    }

    private String createUserAndLogin(String role) throws Exception {
        String email = role.toLowerCase(java.util.Locale.ROOT) + "-" + UUID.randomUUID() + "@example.test";
        String roleName = role.startsWith("ROLE_")
                ? role
                : "ROLE_" + role;

        Long roleId = jdbc.queryForObject(
                "SELECT id FROM roles WHERE name = ?",
                Long.class,
                roleName
        );
        // Support the two common password column names; fail if neither exists.
        String passwordColumn = jdbc.queryForObject("""
                select column_name from information_schema.columns
                where table_schema = 'public' and table_name = 'users'
                  and column_name in ('password', 'password_hash')
                order by case when column_name = 'password' then 0 else 1 end
                limit 1
                """, String.class);
        jdbc.update("insert into users (full_name,email," + passwordColumn +
                        ",role_id,active,created_at,updated_at) values (?,?,?,?,true,current_timestamp,current_timestamp)",
                "Integration " + role, email, encoder.encode(PASSWORD), roleId);
        String body = mvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("email", email, "password", PASSWORD))))
                .andExpect(status().isOk()).andExpect(jsonPath("$.accessToken").isNotEmpty())
                .andReturn().getResponse().getContentAsString();
        return "Bearer " + json.readTree(body).get("accessToken").asText();
    }

    private String code() { return "IT-" + UUID.randomUUID().toString().substring(0, 12).toUpperCase(java.util.Locale.ROOT); }
    private String payload(String code, String name) throws Exception {
        return json.writeValueAsString(Map.of("code", code, "name", name, "city", "Tunis"));
    }
    private ResultActions create(String token, String code, String name) throws Exception {
        return mvc.perform(post(BASE).header("Authorization", token)
                .contentType(MediaType.APPLICATION_JSON).content(payload(code, name)));
    }
    private long createWarehouse(String code) throws Exception {
        String body = create(admin, code, "Warehouse " + code)
                .andExpect(status().isCreated()).andExpect(header().exists("Location"))
                .andExpect(jsonPath("$.code").value(code)).andExpect(jsonPath("$.active").value(true))
                .andReturn().getResponse().getContentAsString();
        return json.readTree(body).get("id").asLong();
    }

    @Test void adminCreatesAndReadsWarehouse() throws Exception {
        String code = code(); long id = createWarehouse(code);
        mvc.perform(get(BASE + "/{id}", id).header("Authorization", admin))
                .andExpect(status().isOk()).andExpect(jsonPath("$.code").value(code));
        assertEquals(1L, jdbc.queryForObject("select count(*) from warehouses where id=? and active=true", Long.class, id));
    }
    @Test void managerCannotCreate() throws Exception { create(manager, code(), "Denied").andExpect(status().isForbidden()); }
    @Test void employeeCannotCreate() throws Exception { create(employee, code(), "Denied").andExpect(status().isForbidden()); }
    @Test void anonymousCannotCreate() throws Exception {
        mvc.perform(post(BASE).contentType(MediaType.APPLICATION_JSON).content(payload(code(), "Denied")))
                .andExpect(status().isUnauthorized());
    }
    @Test void invalidJwtRejected() throws Exception {
        mvc.perform(get(BASE).header("Authorization", "Bearer invalid.jwt.token")).andExpect(status().isUnauthorized());
    }
    @Test void duplicateCodeRejected() throws Exception {
        String code = code(); createWarehouse(code);
        create(admin, code, "Duplicate").andExpect(status().isConflict());
    }
    @Test void invalidPayloadRejected() throws Exception { create(admin, "", "").andExpect(status().isBadRequest()); }
    @Test void managerCanRead() throws Exception {
        long id = createWarehouse(code());
        mvc.perform(get(BASE + "/{id}", id).header("Authorization", manager)).andExpect(status().isOk());
        mvc.perform(get(BASE).header("Authorization", manager)).andExpect(status().isOk()).andExpect(jsonPath("$").isArray());
    }
    @Test void employeeCannotReadFinancialDetails() throws Exception {
        long id = createWarehouse(code());
        mvc.perform(get(BASE + "/{id}", id).header("Authorization", employee)).andExpect(status().isForbidden());
        mvc.perform(get(BASE).header("Authorization", employee)).andExpect(status().isForbidden());
    }
    @Test void employeeCanReadSafeSummaries() throws Exception {
        createWarehouse(code());
        String body = mvc.perform(get(BASE + "/active/summary").header("Authorization", employee))
                .andExpect(status().isOk()).andExpect(jsonPath("$").isArray()).andReturn().getResponse().getContentAsString();
        JsonNode rows = json.readTree(body); assertFalse(rows.isEmpty());
        for (JsonNode row : rows) { assertFalse(row.has("totalStockValue")); assertFalse(row.has("purchasePrice")); assertFalse(row.has("sellingPrice")); }
        mvc.perform(get(BASE + "/default/summary").header("Authorization", employee))
                .andExpect(status().isOk()).andExpect(jsonPath("$.totalStockValue").doesNotExist());
    }
    @Test void missingWarehouseReturns404() throws Exception {
        mvc.perform(get(BASE + "/{id}", Long.MAX_VALUE).header("Authorization", admin)).andExpect(status().isNotFound());
    }
    @Test void adminCanUpdate() throws Exception {
        String code = code(); long id = createWarehouse(code);
        mvc.perform(put(BASE + "/{id}", id).header("Authorization", admin).contentType(MediaType.APPLICATION_JSON)
                .content(payload(code, "Updated Warehouse"))).andExpect(status().isOk()).andExpect(jsonPath("$.name").value("Updated Warehouse"));
        assertEquals("Updated Warehouse", jdbc.queryForObject("select name from warehouses where id=?", String.class, id));
    }
    @Test void managerCannotUpdate() throws Exception {
        String code = code(); long id = createWarehouse(code);
        mvc.perform(put(BASE + "/{id}", id).header("Authorization", manager).contentType(MediaType.APPLICATION_JSON)
                .content(payload(code, "Denied"))).andExpect(status().isForbidden());
    }
    @Test void searchAndCodeLookup() throws Exception {
        String code = code(); createWarehouse(code);
        mvc.perform(get(BASE + "/search").param("keyword", code).header("Authorization", admin))
                .andExpect(status().isOk()).andExpect(jsonPath("$[0].code").value(code));
        mvc.perform(get(BASE + "/code/{code}", code).header("Authorization", admin))
                .andExpect(status().isOk()).andExpect(jsonPath("$.code").value(code));
    }
    @Test void archiveAndRestore() throws Exception {
        long id = createWarehouse(code());
        mvc.perform(patch(BASE + "/{id}/archive", id).header("Authorization", admin)).andExpect(status().isNoContent());
        assertEquals(Boolean.FALSE, jdbc.queryForObject("select active from warehouses where id=?", Boolean.class, id));
        mvc.perform(patch(BASE + "/{id}/restore", id).header("Authorization", admin)).andExpect(status().isNoContent());
        assertEquals(Boolean.TRUE, jdbc.queryForObject("select active from warehouses where id=?", Boolean.class, id));
    }
    @Test void managerAndEmployeeCannotArchiveRestoreOrSetDefault() throws Exception {
        long id = createWarehouse(code());
        for (String token : new String[]{manager, employee}) {
            for (String action : new String[]{"archive", "restore", "default"}) {
                mvc.perform(patch(BASE + "/{id}/" + action, id).header("Authorization", token)).andExpect(status().isForbidden());
            }
        }
    }
    @Test void cannotArchiveDefaultWarehouse() throws Exception {
        long id = defaultId();
        mvc.perform(patch(BASE + "/{id}/archive", id).header("Authorization", admin)).andExpect(status().isBadRequest());
        assertEquals(Boolean.TRUE, jdbc.queryForObject("select active from warehouses where id=?", Boolean.class, id));
    }
    @Test void switchDefaultWarehouseAndRestoreOriginal() throws Exception {
        long original = defaultId(); long replacement = createWarehouse(code());
        try {
            mvc.perform(patch(BASE + "/{id}/default", replacement).header("Authorization", admin)).andExpect(status().isOk());
            assertEquals(replacement, defaultId());
            assertEquals(1L, jdbc.queryForObject("select count(*) from warehouses where is_default=true", Long.class));
            mvc.perform(get(BASE + "/default").header("Authorization", admin)).andExpect(status().isOk()).andExpect(jsonPath("$.id").value(replacement));
        } finally {
            mvc.perform(patch(BASE + "/{id}/default", original).header("Authorization", admin)).andExpect(status().isOk());
        }
        assertEquals(original, defaultId());
    }
    private long defaultId() {
        return jdbc.queryForObject("select id from warehouses where is_default=true and active=true", Long.class);
    }
}
