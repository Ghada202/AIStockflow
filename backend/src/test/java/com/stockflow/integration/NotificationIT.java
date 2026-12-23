package com.stockflow.integration;

import com.stockflow.StockApplication;

import com.fasterxml.jackson.databind.JsonNode;
import java.util.List;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.BeforeEach;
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
class NotificationIT {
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

    private static final String TRANSFERS = "/api/transfers";
    private long source, destination, first, second;

    @BeforeEach
    void fixture() throws Exception {
        source = createWarehouse(code());
        destination = createWarehouse(code());
        long category = createEntity("/api/categories", Map.of("name", code()));
        first = product(category);
        second = product(category);
        entry(first, 30);
        entry(second, 20);
    }

    private long product(long category) throws Exception {
        return createEntity("/api/products", Map.of("sku", code(), "name", "Transfer product",
                "categoryId", category, "purchasePrice", 10, "sellingPrice", 15, "minStock", 5));
    }
    private long createEntity(String path, Map<String, ?> data) throws Exception {
        return response(send(post(path), admin, data).andExpect(status().isCreated())).get("id").asLong();
    }
    private ResultActions send(org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder request,
                               String token, Map<String, ?> data) throws Exception {
        if (token != null) request.header("Authorization", token);
        if (data != null) request.contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsString(data));
        return mvc.perform(request);
    }
    private JsonNode response(ResultActions result) throws Exception {
        return json.readTree(result.andReturn().getResponse().getContentAsString());
    }
    private void entry(long product, int quantity) throws Exception {
        send(post("/api/warehouse-stocks/warehouse/" + source + "/entry"), admin,
                Map.of("productId", product, "quantity", quantity, "reason", "Test setup"))
                .andExpect(status().isCreated());
    }
    private Map<String, Object> item(long product, int quantity) {
        return Map.of("productId", product, "quantity", quantity);
    }
    private Map<String, Object> request(long from, long to, List<Map<String, Object>> items) {
        return Map.of("sourceWarehouseId", from, "destinationWarehouseId", to,
                "reason", "Integration transfer", "items", items);
    }
    private Map<String, Object> validRequest() {
        return request(source, destination, List.of(item(first, 10), item(second, 7)));
    }
    private ResultActions createTransfer(String token, Map<String, Object> data) throws Exception {
        return send(post(TRANSFERS), token, data);
    }
    private long pending(String token) throws Exception {
        return response(createTransfer(token, validRequest()).andExpect(status().isCreated())
                .andExpect(header().exists("Location")).andExpect(jsonPath("$.status").value("PENDING")))
                .get("id").asLong();
    }
    private ResultActions action(String token, long id, String action) throws Exception {
        return send(patch(TRANSFERS + "/" + id + "/" + action), token, null);
    }
    private static final String N = "/api/notifications";
    private long scalar(String sql, Object... args) {
        return jdbc.queryForObject(sql, Long.class, args);
    }
    private ResultActions read(String path, String token) throws Exception {
        return send(get(N + path), token, null);
    }
    private ResultActions resolve(long id, String token) throws Exception {
        return send(patch(N + "/" + id + "/resolve"), token, null);
    }
    private void move(long product, long warehouse, String operation, int quantity) throws Exception {
        send(post("/api/warehouse-stocks/warehouse/" + warehouse + "/" + operation), employee,
                Map.of("productId", product, "quantity", quantity, "reason", "Notification test"))
                .andExpect(status().isCreated());
    }
    private long alert(long product, Long warehouse, String type) {
        String scope = warehouse == null ? "GLOBAL" : "WAREHOUSE";
        assertEquals(1, scalar("select count(*) from notifications where product_id=? and scope=? and warehouse_id is not distinct from cast(? as bigint) and resolved=false", product, scope, warehouse));
        return scalar("select id from notifications where product_id=? and scope=? and warehouse_id is not distinct from cast(? as bigint) and type=? and resolved=false", product, scope, warehouse, type);
    }
    private long event(long transfer, String type) {
        assertEquals(1, scalar("select count(*) from notifications where transfer_id=? and scope='TRANSFER' and type=?", transfer, type));
        return scalar("select id from notifications where transfer_id=? and type=?", transfer, type);
    }
    private void resolved(long id, boolean expected) {
        assertEquals(expected, jdbc.queryForObject("select resolved from notifications where id=?", Boolean.class, id));
        assertEquals(expected, jdbc.queryForObject("select resolved_at is not null from notifications where id=?", Boolean.class, id));
    }
    private long lowGlobal() throws Exception {
        move(first, source, "exit", 26);
        return alert(first, null, "LOW_STOCK");
    }
    @Test void globalLowStock() throws Exception {
        long id = lowGlobal();
        read("/" + id, admin).andExpect(status().isOk()).andExpect(jsonPath("$.scope").value("GLOBAL"));
    }
    @Test void globalOutOfStockReplacesLow() throws Exception {
        long old = lowGlobal();
        move(first, source, "exit", 4);
        resolved(old, true);
        resolved(alert(first, null, "OUT_OF_STOCK"), false);
    }
    @Test void globalRestockResolves() throws Exception {
        long id = lowGlobal();
        move(first, source, "entry", 10);
        resolved(id, true);
        assertEquals(0, scalar("select count(*) from notifications where product_id=? and scope='GLOBAL' and resolved=false", first));
    }
    @Test void repeatedLowStockDoesNotDuplicate() throws Exception {
        long id = lowGlobal();
        move(first, source, "exit", 1);
        assertEquals(id, alert(first, null, "LOW_STOCK"));
    }
    @Test void localLowWhileGlobalHealthy() throws Exception {
        move(first, destination, "entry", 20);
        move(first, source, "exit", 26);
        resolved(alert(first, source, "WAREHOUSE_LOW_STOCK"), false);
        assertEquals(0, scalar("select count(*) from notifications where product_id=? and scope='GLOBAL' and resolved=false", first));
    }
    @Test void localOutReplacesLowAndRestockResolves() throws Exception {
        move(first, source, "exit", 26);
        long low = alert(first, source, "WAREHOUSE_LOW_STOCK");
        move(first, source, "exit", 4);
        resolved(low, true);
        long out = alert(first, source, "WAREHOUSE_OUT_OF_STOCK");
        move(first, source, "entry", 10);
        resolved(out, true);
    }
    @Test void localThresholdCreatesAndResolvesAlert() throws Exception {
        String path = "/api/warehouse-stocks/warehouse/" + source + "/product/" + first + "/min-stock";
        send(patch(path), manager, Map.of("minStock", 30)).andExpect(status().isOk());
        long id = alert(first, source, "WAREHOUSE_LOW_STOCK");
        send(patch(path), manager, Map.of("minStock", 5)).andExpect(status().isOk());
        resolved(id, true);
    }
    @Test void localRepeatedLowDoesNotDuplicate() throws Exception {
        move(first, source, "exit", 26);
        long id = alert(first, source, "WAREHOUSE_LOW_STOCK");
        move(first, source, "exit", 1);
        assertEquals(id, alert(first, source, "WAREHOUSE_LOW_STOCK"));
    }
    @Test void pendingTransferCreatesEvent() throws Exception {
        long t = pending(admin);
        resolved(event(t, "TRANSFER_PENDING"), false);
        read("/transfer/" + t, manager).andExpect(status().isOk()).andExpect(jsonPath("$.totalElements").value(1));
    }
    @Test void completionResolvesPendingAndCreatesEvent() throws Exception {
        long t = pending(admin), p = event(t, "TRANSFER_PENDING");
        action(manager, t, "complete").andExpect(status().isOk());
        resolved(p, true);
        resolved(event(t, "TRANSFER_COMPLETED"), false);
        action(manager, t, "complete").andExpect(status().isBadRequest());
        event(t, "TRANSFER_COMPLETED");
    }
    @Test void cancellationResolvesPendingAndCreatesEvent() throws Exception {
        long t = pending(manager), p = event(t, "TRANSFER_PENDING");
        action(admin, t, "cancel").andExpect(status().isOk());
        resolved(p, true);
        resolved(event(t, "TRANSFER_CANCELLED"), false);
        action(admin, t, "cancel").andExpect(status().isBadRequest());
        event(t, "TRANSFER_CANCELLED");
    }
    @Test void failedCompletionDoesNotCreateTerminalEvent() throws Exception {
        long t = pending(admin), p = event(t, "TRANSFER_PENDING");
        move(second, source, "exit", 15);
        action(manager, t, "complete").andExpect(status().isConflict());
        resolved(p, false);
        assertEquals(0, scalar("select count(*) from notifications where transfer_id=? and type in ('TRANSFER_COMPLETED','TRANSFER_CANCELLED')", t));
    }
    @Test void manualResolutionOfTerminalEvent() throws Exception {
        long t = pending(admin);
        action(admin, t, "complete").andExpect(status().isOk());
        long id = event(t, "TRANSFER_COMPLETED");
        resolve(id, manager).andExpect(status().isOk()).andExpect(jsonPath("$.resolved").value(true));
        resolved(id, true);
    }
    @Test void cannotManuallyResolveStockOrPending() throws Exception {
        long t = pending(admin), p = event(t, "TRANSFER_PENDING");
        long id = lowGlobal();
        resolve(id, admin).andExpect(status().isBadRequest());
        resolve(p, admin).andExpect(status().isBadRequest());
        resolved(id, false); resolved(p, false);
    }
    @Test void paginationAndFilters() throws Exception {
        pending(admin);
        lowGlobal();
        read("/page?page=0&size=1", admin).andExpect(status().isOk()).andExpect(jsonPath("$.content.length()").value(1));
        read("/unresolved/page?size=1", manager).andExpect(status().isOk()).andExpect(jsonPath("$.content[0].resolved").value(false));
        read("/search?scope=GLOBAL&type=LOW_STOCK&resolved=false&size=100", admin)
                .andExpect(status().isOk()).andExpect(jsonPath("$.content[0].scope").value("GLOBAL"))
                .andExpect(jsonPath("$.content[0].type").value("LOW_STOCK")).andExpect(jsonPath("$.content[0].resolved").value(false));
        read("/scope/TRANSFER", admin).andExpect(status().isOk()).andExpect(jsonPath("$.content[0].scope").value("TRANSFER"));
        read("/type/LOW_STOCK", manager).andExpect(status().isOk()).andExpect(jsonPath("$.content[0].type").value("LOW_STOCK"));
    }
    @Test void statisticsMatchDatabase() throws Exception {
        pending(admin);
        lowGlobal();
        read("/stats", admin).andExpect(status().isOk())
                .andExpect(jsonPath("$.totalNotifications").value(scalar("select count(*) from notifications")))
                .andExpect(jsonPath("$.unresolvedNotifications").value(scalar("select count(*) from notifications where resolved=false")))
                .andExpect(jsonPath("$.resolvedNotifications").value(scalar("select count(*) from notifications where resolved=true")));
        read("/count/unresolved", manager).andExpect(status().isOk()).andExpect(content().string(Long.toString(scalar("select count(*) from notifications where resolved=false"))));
    }
    @Test void employeeCannotReadOrResolve() throws Exception {
        long t = pending(admin); action(admin,t,"cancel").andExpect(status().isOk());
        long id = event(t,"TRANSFER_CANCELLED");
        for (String path : List.of("", "/unresolved", "/page", "/stats", "/search", "/" + id))
            read(path, employee).andExpect(status().isForbidden());
        resolve(id, employee).andExpect(status().isForbidden()); resolved(id,false);
    }
    @Test void anonymousAndInvalidJwtRejected() throws Exception {
        read("", null).andExpect(status().isUnauthorized());
        read("/stats", "Bearer invalid").andExpect(status().isUnauthorized());
    }
    @Test void invalidFiltersAndMissingNotification() throws Exception {
        read("/scope/INVALID", admin).andExpect(status().isBadRequest());
        read("/type/INVALID", admin).andExpect(status().isBadRequest());
        read("/" + Long.MAX_VALUE, admin).andExpect(status().isNotFound());
    }
    @Test void legacyListsAndWarehouseFilter() throws Exception {
        long id = lowGlobal();
        read("", admin).andExpect(status().isOk()).andExpect(jsonPath("$").isArray());
        read("/unresolved", manager).andExpect(status().isOk()).andExpect(jsonPath("$").isArray());
        read("/product/" + first, admin).andExpect(status().isOk()).andExpect(jsonPath("$").isArray());
        read("/warehouse/" + source, manager).andExpect(status().isOk()).andExpect(jsonPath("$.content[0].warehouseId").value(source));
        resolved(id,false);
    }
}
