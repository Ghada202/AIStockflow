package com.stockflow.integration.commercial;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.TestInstance;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.testcontainers.containers.PostgreSQLContainer;

import java.math.BigDecimal;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/**
 * One disposable PostgreSQL container for all commercial integration classes.
 * It lives for this test JVM; Testcontainers/Ryuk removes it at JVM exit.
 * Do not annotate with @Transactional: requests must commit, then SQL verifies them.
 */
@SpringBootTest
@AutoConfigureMockMvc
@TestInstance(TestInstance.Lifecycle.PER_CLASS)
abstract class CommercialITSupport {

    static final PostgreSQLContainer<?> PG = new PostgreSQLContainer<>("postgres:17-alpine")
            .withDatabaseName("stockflow_commercial_it")
            .withUsername("stockflow_test")
            .withPassword("stockflow_test");

    static { PG.start(); }

    @DynamicPropertySource
    static void properties(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", PG::getJdbcUrl);
        registry.add("spring.datasource.username", PG::getUsername);
        registry.add("spring.datasource.password", PG::getPassword);
        registry.add("spring.flyway.url", PG::getJdbcUrl);
        registry.add("spring.flyway.user", PG::getUsername);
        registry.add("spring.flyway.password", PG::getPassword);
        registry.add("spring.flyway.enabled", () -> true);
        registry.add("spring.flyway.validate-on-migrate", () -> true);
        registry.add("spring.flyway.clean-disabled", () -> true);
        registry.add("spring.jpa.hibernate.ddl-auto", () -> "validate");
        registry.add("spring.jpa.open-in-view", () -> false);
        registry.add("application.security.jwt.secret-key", () ->
                "c3RvY2tmbG93LWludGVncmF0aW9uLXRlc3Qtc2VjcmV0LWtleS0yMDI2");
        registry.add("application.security.jwt.expiration", () -> 3600000);
        // Test-only synthetic rate. Not a legal or production tax rate.
        registry.add("stockflow.commercial.sales-tax-rate", () -> "10");
        // Only in this isolated throwaway database; do not copy into application.properties.
        registry.add("stockflow.commercial.stock-posting-enabled", () -> true);
    }

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;
    @Autowired JdbcTemplate jdbc;
    @Autowired PasswordEncoder encoder;

    String admin, manager, employee, otherEmployee;
    static final String PASSWORD = "StockFlow-Test-2026!";
    static final String CUSTOMERS = "/api/customers";
    static final String PURCHASES = "/api/purchase-orders";
    static final String SALES = "/api/sales-orders";
    static final String INVOICES = "/api/invoices";
    static final String COMPANY = "/api/company-settings";

    @BeforeAll
    void loginUsers() throws Exception {
        assertEquals("stockflow_commercial_it", jdbc.queryForObject("select current_database()", String.class),
                "Refusing fixtures outside integration test database");
        admin = login("ADMIN");
        manager = login("MANAGER");
        employee = login("EMPLOYEE");
        otherEmployee = login("EMPLOYEE");
    }

    String login(String role) throws Exception {
        String email = role.toLowerCase(Locale.ROOT) + "-" + UUID.randomUUID() + "@example.test";
        // Existing V5 installations have used both prefixed and unprefixed role names.
        Long roleId = jdbc.queryForObject(
                "select id from roles where name in (?,?) order by case when name=? then 0 else 1 end limit 1",
                Long.class, "ROLE_" + role, role, "ROLE_" + role);
        String column = jdbc.queryForObject("""
                select column_name from information_schema.columns
                where table_schema = 'public' and table_name = 'users'
                  and column_name in ('password', 'password_hash')
                order by case when column_name = 'password' then 0 else 1 end limit 1
                """, String.class);
        assertTrue("password".equals(column) || "password_hash".equals(column));
        jdbc.update("insert into users (full_name,email," + column +
                        ",role_id,active,created_at,updated_at) values (?,?,?,?,true,current_timestamp,current_timestamp)",
                "Commercial IT " + role, email, encoder.encode(PASSWORD), roleId);
        JsonNode body = body(send(post("/api/auth/login"), null, Map.of("email", email, "password", PASSWORD))
                .andExpect(status().isOk()).andExpect(jsonPath("$.accessToken").isNotEmpty()));
        return "Bearer " + body.path("accessToken").asText();
    }

    String code() {
        return "IT-" + UUID.randomUUID().toString().substring(0, 12).toUpperCase(Locale.ROOT);
    }

    ResultActions send(MockHttpServletRequestBuilder request, String token, Object data) throws Exception {
        if (token != null) request.header("Authorization", token);
        if (data != null) request.contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsBytes(data));
        return mvc.perform(request);
    }

    JsonNode body(ResultActions result) throws Exception {
        return json.readTree(result.andReturn().getResponse().getContentAsByteArray());
    }

    JsonNode read(String path, String token) throws Exception {
        return body(send(get(path), token, null).andExpect(status().isOk()));
    }

    long create(String path, String token, Map<String, ?> data) throws Exception {
        long id = body(send(post(path), token, data).andExpect(status().isCreated())).path("id").asLong();
        assertTrue(id > 0, "Missing response ID: " + path);
        return id;
    }

    long scalar(String sql, Object... args) {
        return jdbc.queryForObject(sql, Long.class, args);
    }

    void money(JsonNode node, String field, String expected) {
        assertTrue(node.path(field).isNumber(), field + " missing");
        assertEquals(0, new BigDecimal(expected).compareTo(node.path(field).decimalValue()), field);
    }

    Map<String, Object> company(String name) {
        return Map.of("legalName", name, "taxNumber", "MF-TEST", "address", "Rue de Tunis",
                "email", "demo@example.test", "phone", "00000000", "currency", "TND");
    }

    void setupCompany(String name) throws Exception {
        send(put(COMPANY), admin, company(name)).andExpect(status().isOk());
    }

    Map<String, Object> customerBody(String code, String name) {
        return Map.of("code", code, "name", name, "taxNumber", "MF-CLIENT",
                "email", "client@example.test", "phone", "00000000", "address", "Tunis");
    }

    long customer(String name) throws Exception {
        return create(CUSTOMERS, admin, customerBody(code(), name));
    }

    long warehouse() throws Exception {
        return create("/api/warehouses", admin, Map.of("code", code(), "name", "Commercial IT", "city", "Tunis"));
    }

    long supplier() throws Exception {
        String unique = code();
        return create("/api/suppliers", admin, Map.of("name", unique, "email", unique.toLowerCase(Locale.ROOT) + "@example.test",
                "phone", "00000000", "address", "Tunis"));
    }

    long category() throws Exception {
        return create("/api/categories", admin, Map.of("name", code()));
    }

    long product(long category, String name) throws Exception {
        return create("/api/products", admin, Map.of("sku", code(), "name", name,
                "categoryId", category, "purchasePrice", 10, "sellingPrice", 15, "minStock", 5));
    }

    void entry(long warehouse, long product, int qty) throws Exception {
        send(post("/api/warehouse-stocks/warehouse/" + warehouse + "/entry"), admin,
                Map.of("productId", product, "quantity", qty, "reason", "Commercial IT setup"))
                .andExpect(status().isCreated());
    }

    long local(long warehouse, long product) {
        return scalar("select coalesce(sum(quantity),0) from warehouse_stocks where warehouse_id=? and product_id=?",
                warehouse, product);
    }

    void assertStock(long warehouse, long product, long expected) {
        assertEquals(expected, local(warehouse, product));
        long sum = scalar("select coalesce(sum(quantity),0) from warehouse_stocks where product_id=?", product);
        assertEquals(sum, scalar("select quantity from products where id=?", product));
    }

    long moves(long product) {
        return scalar("select count(*) from stock_movements where product_id=?", product);
    }

    Map<String, Object> purchaseLine(long product, int quantity) {
        return Map.of("productId", product, "quantity", quantity,
                "unitPrice", 10, "discountRate", 0, "taxRate", 10);
    }

    Map<String, Object> purchaseBody(long supplier, long warehouse, List<Map<String, Object>> items) {
        return Map.of("supplierId", supplier, "warehouseId", warehouse, "items", items);
    }

    JsonNode newPurchase(long warehouse, long product, int qty) throws Exception {
        return body(send(post(PURCHASES), manager,
                purchaseBody(supplier(), warehouse, List.of(purchaseLine(product, qty))))
                .andExpect(status().isCreated()));
    }

    void confirmPurchase(long order) throws Exception {
        send(patch(PURCHASES + "/" + order + "/confirm"), manager, null)
                .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("CONFIRMED"));
    }

    Map<String, Object> receiptBody(String key, long line, int quantity) {
        return Map.of("requestKey", key, "items", List.of(Map.of("purchaseOrderItemId", line, "quantity", quantity)));
    }

    Map<String, Object> saleLine(long product, int quantity) {
        return Map.of("productId", product, "quantity", quantity);
    }

    Map<String, Object> saleBody(long customer, long warehouse, List<Map<String, Object>> items) {
        return Map.of("customerId", customer, "warehouseId", warehouse, "items", items);
    }

    long newSale(String token, long customer, long warehouse, long product, int qty) throws Exception {
        return create(SALES, token, saleBody(customer, warehouse, List.of(saleLine(product, qty))));
    }

    long confirmSale(long sale, String token) throws Exception {
        JsonNode confirmed = body(send(patch(SALES + "/" + sale + "/confirm"), token, null)
                .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("CONFIRMED"))
                .andExpect(jsonPath("$.invoiceId").isNumber()));
        return confirmed.path("invoiceId").asLong();
    }

    record Issued(long invoice, long sale, long customer, long warehouse, long product) {}

    Issued issue() throws Exception {
        setupCompany("Société Historique");
        long w = warehouse(), p = product(category(), "Produit été historique"), c = customer("Client Historique");
        entry(w, p, 20);
        long sale = newSale(employee, c, w, p, 2);
        return new Issued(confirmSale(sale, employee), sale, c, w, p);
    }

    Map<String, Object> payment(String key, String amount) {
        return Map.of("requestKey", key, "amount", new BigDecimal(amount), "method", "CASH", "reference", "IT");
    }
}
