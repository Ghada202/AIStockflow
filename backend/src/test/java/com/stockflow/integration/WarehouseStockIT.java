package com.stockflow.integration;

import com.stockflow.StockApplication;

import com.fasterxml.jackson.databind.JsonNode;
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
class WarehouseStockIT {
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

    private static final String STOCK = "/api/warehouse-stocks";
    private long product, warehouse, other;

    @BeforeEach
    void fixture() throws Exception {
        warehouse = createWarehouse(code());
        other = createWarehouse(code());
        long category = createEntity("/api/categories", Map.of("name", code()));
        product = createEntity("/api/products", Map.of(
                "sku", code(), "name", "Integration product", "categoryId", category,
                "purchasePrice", 10, "sellingPrice", 15, "minStock", 5));
        assertStock(0, 0, 0);
    }

    private long createEntity(String path, Map<String, ?> data) throws Exception {
        return json.readTree(send(post(path), admin, data).andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString()).get("id").asLong();
    }

    private ResultActions send(org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder request,
                               String token, Map<String, ?> data) throws Exception {
        if (token != null) request.header("Authorization", token);
        if (data != null) request.contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsString(data));
        return mvc.perform(request);
    }

    private String local(long w) { return STOCK + "/warehouse/" + w; }
    private String item(long w) { return local(w) + "/product/" + product; }
    private ResultActions associate(String token, long w, int min) throws Exception {
        return send(post(STOCK), token, Map.of("warehouseId", w, "productId", product, "minStock", min));
    }
    private ResultActions move(String token, long w, String operation, int quantity) throws Exception {
        return send(post(local(w) + "/" + operation), token, Map.of("productId", product,
                operation.equals("adjust") ? "targetQuantity" : "quantity", quantity, "reason", "Integration test"));
    }
    private ResultActions threshold(String token, int min) throws Exception {
        return send(patch(item(warehouse) + "/min-stock"), token, Map.of("minStock", min));
    }
    private long scalar(String sql, Object... args) { return jdbc.queryForObject(sql, Long.class, args); }
    private long quantity(long w) {
        return scalar("select coalesce(sum(quantity),0) from warehouse_stocks where warehouse_id=? and product_id=?", w, product);
    }
    private long movements() { return scalar("select count(*) from stock_movements where product_id=?", product); }
    private void assertStock(long first, long second, long global) {
        assertEquals(first, quantity(warehouse));
        assertEquals(second, quantity(other));
        assertEquals(global, scalar("select quantity from products where id=?", product));
        assertEquals(global, scalar("select coalesce(sum(quantity),0) from warehouse_stocks where product_id=?", product));
    }

    @Test void adminCreatesLocalStock() throws Exception {
        associate(admin, warehouse, 5).andExpect(status().isCreated()).andExpect(jsonPath("$.quantity").value(0));
        assertEquals(1, scalar("select count(*) from warehouse_stocks where warehouse_id=? and product_id=?", warehouse, product));
        assertStock(0,0,0);
    }
    @Test void managerCreatesLocalStock() throws Exception {
        associate(manager, warehouse, 5).andExpect(status().isCreated());
    }
    @Test void duplicateAssociationRejected() throws Exception {
        associate(admin, warehouse, 5).andExpect(status().isCreated());
        associate(admin, warehouse, 5).andExpect(status().isConflict());
        assertEquals(1, scalar("select count(*) from warehouse_stocks where warehouse_id=? and product_id=?", warehouse, product));
    }
    @Test void employeeCannotAssociate() throws Exception {
        associate(employee, warehouse, 5).andExpect(status().isForbidden());
    }
    @Test void entriesAcrossWarehouses() throws Exception {
        move(admin, warehouse, "entry", 20).andExpect(status().isCreated());
        move(manager, other, "entry", 10).andExpect(status().isCreated());
        move(employee, warehouse, "entry", 5).andExpect(status().isCreated());
        assertStock(25,10,35);
        assertEquals(3, movements());
    }
    @Test void employeeExit() throws Exception {
        move(admin, warehouse, "entry", 20).andExpect(status().isCreated());
        move(employee, warehouse, "exit", 7).andExpect(status().isCreated())
                .andExpect(jsonPath("$.previousQuantity").value(20)).andExpect(jsonPath("$.newQuantity").value(13));
        assertStock(13,0,13);
    }
    @Test void insufficientLocalStockRollsBack() throws Exception {
        move(admin, warehouse, "entry", 3).andExpect(status().isCreated());
        move(admin, other, "entry", 50).andExpect(status().isCreated());
        long before = movements();
        move(employee, warehouse, "exit", 4).andExpect(status().isConflict());
        assertStock(3,50,53); assertEquals(before, movements());
    }
    @Test void adjustmentsSetAbsoluteQuantity() throws Exception {
        move(admin, warehouse, "entry", 20).andExpect(status().isCreated());
        move(manager, warehouse, "adjust", 8).andExpect(status().isCreated());
        assertStock(8,0,8);
        move(admin, warehouse, "adjust", 30).andExpect(status().isCreated());
        assertStock(30,0,30);
        move(admin, warehouse, "adjust", 0).andExpect(status().isCreated());
        assertStock(0,0,0);
    }
    @Test void employeeCannotAdjust() throws Exception {
        move(admin, warehouse, "entry", 10).andExpect(status().isCreated());
        move(employee, warehouse, "adjust", 2).andExpect(status().isForbidden());
        assertStock(10,0,10); assertEquals(1,movements());
    }
    @Test void adjustmentRequiresReason() throws Exception {
        send(post(local(warehouse)+"/adjust"), admin, Map.of("productId",product,"targetQuantity",5))
                .andExpect(status().isBadRequest());
        assertStock(0,0,0); assertEquals(0,movements());
    }
    @Test void invalidQuantitiesRejected() throws Exception {
        move(admin, warehouse, "entry", 0).andExpect(status().isBadRequest());
        move(admin, warehouse, "exit", -1).andExpect(status().isBadRequest());
        move(admin, warehouse, "adjust", -1).andExpect(status().isBadRequest());
        assertStock(0,0,0); assertEquals(0,movements());
    }
    @Test void thresholdUpdateAndLowStock() throws Exception {
        move(admin, warehouse, "entry", 6).andExpect(status().isCreated());
        threshold(manager, 6).andExpect(status().isOk()).andExpect(jsonPath("$.minStock").value(6));
        send(get(local(warehouse)+"/low-stock"), admin, null).andExpect(status().isOk())
                .andExpect(jsonPath("$[0].productId").value(product));
        assertStock(6,0,6);
    }
    @Test void invalidAndForbiddenThresholds() throws Exception {
        associate(admin, warehouse, 5).andExpect(status().isCreated());
        threshold(admin,-1).andExpect(status().isBadRequest());
        threshold(employee,2).andExpect(status().isForbidden());
        assertEquals(5,scalar("select min_stock from warehouse_stocks where warehouse_id=? and product_id=?",warehouse,product));
    }
    @Test void outOfStockAfterExit() throws Exception {
        move(admin, warehouse, "entry", 5).andExpect(status().isCreated());
        move(manager, warehouse, "exit", 5).andExpect(status().isCreated());
        send(get(local(warehouse)+"/out-of-stock"),admin,null).andExpect(status().isOk())
                .andExpect(jsonPath("$[0].productId").value(product));
        assertStock(0,0,0);
    }
    @Test void employeeReadsSafeSummaryButNotFinancialDetails() throws Exception {
        move(admin,warehouse,"entry",12).andExpect(status().isCreated());
        send(get(item(warehouse)),employee,null).andExpect(status().isForbidden());
        send(get(local(warehouse)+"/value"),employee,null).andExpect(status().isForbidden());
        send(get(local(warehouse)+"/summary"),employee,null).andExpect(status().isOk())
                .andExpect(jsonPath("$[0].quantity").value(12))
                .andExpect(jsonPath("$[0].purchasePrice").doesNotHaveJsonPath())
                .andExpect(jsonPath("$[0].sellingPrice").doesNotHaveJsonPath())
                .andExpect(jsonPath("$[0].stockValue").doesNotHaveJsonPath());
        send(get(STOCK+"/product/"+product+"/quantity"),employee,null).andExpect(status().isOk()).andExpect(content().string("12"));
    }
    @Test void adminSynchronizesGlobalStock() throws Exception {
        move(admin,warehouse,"entry",12).andExpect(status().isCreated());
        move(admin,other,"entry",8).andExpect(status().isCreated());
        long before = movements();
        // Deliberately corrupt only the cached aggregate in the isolated test database.
        jdbc.update("update products set quantity=? where id=?", 1, product);
        send(post(STOCK+"/product/"+product+"/synchronize"),admin,null).andExpect(status().isOk()).andExpect(content().string("20"));
        assertStock(12,8,20); assertEquals(before,movements());
    }
    @Test void synchronizationRestrictedToAdmin() throws Exception {
        for (String token : new String[]{manager,employee})
            send(post(STOCK+"/product/"+product+"/synchronize"),token,null).andExpect(status().isForbidden());
    }
    @Test void anonymousAndInvalidJwtRejected() throws Exception {
        move(null,warehouse,"entry",5).andExpect(status().isUnauthorized());
        move("Bearer invalid-token",warehouse,"entry",5).andExpect(status().isUnauthorized());
        assertStock(0,0,0); assertEquals(0,movements());
    }
    @Test void archivedWarehouseRejectsEntry() throws Exception {
        send(patch(BASE+"/"+warehouse+"/archive"),admin,null).andExpect(status().isNoContent());
        move(admin,warehouse,"entry",5).andExpect(status().is4xxClientError());
        assertStock(0,0,0); assertEquals(0,movements());
    }
    @Test void managerReadsFullStock() throws Exception {
        move(admin,warehouse,"entry",4).andExpect(status().isCreated());
        send(get(item(warehouse)),manager,null).andExpect(status().isOk())
                .andExpect(jsonPath("$.quantity").value(4)).andExpect(jsonPath("$.purchasePrice").value(10));
    }
}
