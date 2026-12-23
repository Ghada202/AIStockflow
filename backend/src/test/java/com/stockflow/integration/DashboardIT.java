package com.stockflow.integration;

import com.stockflow.StockApplication;
import com.fasterxml.jackson.databind.JsonNode;
import java.util.List;
import java.time.LocalDate;
import java.time.ZoneId;
import java.math.BigDecimal;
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
class DashboardIT {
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
    private static final String D = "/api/dashboard";
    private LocalDate today() { return LocalDate.now(ZoneId.of("Africa/Tunis")); }
    private long scalar(String sql, Object... args) {
        return jdbc.queryForObject(sql, Long.class, args);
    }
    private JsonNode read(String path, String token) throws Exception {
        return response(send(get(D + path), token, null).andExpect(status().isOk()));
    }
    private String period(LocalDate from, LocalDate to) {
        return "?startDate=" + from + "&endDate=" + to;
    }
    private void number(JsonNode node, String field, long expected) {
        assertTrue(node.path(field).isNumber(), "Missing numeric field: " + field);
        assertEquals(expected, node.get(field).asLong(), field);
    }
    private void money(JsonNode node, String field, BigDecimal expected) {
        assertTrue(node.path(field).isNumber(), "Missing monetary field: " + field);
        assertEquals(0, expected.compareTo(node.get(field).decimalValue()), field);
    }
    private void move(long product, String operation, int quantity) throws Exception {
        send(post("/api/warehouse-stocks/warehouse/" + source + "/" + operation), admin,
                Map.of("productId", product, operation.equals("adjust") ? "targetQuantity" : "quantity", quantity,
                        "reason", "Dashboard test")).andExpect(status().isCreated());
    }
    private void noFinancialFields(JsonNode node) {
        if (node.isObject()) {
            for (String key : List.of("purchasePrice", "sellingPrice", "stockValue", "totalStockValue", "totalUsers", "activeUsers"))
                assertFalse(node.has(key), "Unexpected field: " + key);
        }
        if (node.isContainerNode()) node.elements().forEachRemaining(this::noFinancialFields);
    }
    private long totalUnits() {
        return scalar("select coalesce(sum(ws.quantity),0) from warehouse_stocks ws join products p on p.id=ws.product_id join warehouses w on w.id=ws.warehouse_id where p.active and w.active");
    }
    private BigDecimal totalValue() {
        return jdbc.queryForObject("select coalesce(sum(ws.quantity*p.purchase_price),0) from warehouse_stocks ws join products p on p.id=ws.product_id join warehouses w on w.id=ws.warehouse_id where p.active and w.active", BigDecimal.class);
    }
    @Test void legacyAliasesMatch() throws Exception {
        JsonNode legacy = read("", admin);
        assertEquals(legacy, read("/stats", manager));
        assertEquals(legacy, read("/kpi", admin));
        number(legacy, "totalUnits", totalUnits());
        money(legacy, "totalStockValue", totalValue());
    }
    @Test void globalKpisMatchDatabase() throws Exception {
        JsonNode global = read("/global", admin);
        number(global, "totalProducts", scalar("select count(*) from products where active"));
        number(global, "totalWarehouses", scalar("select count(*) from warehouses"));
        number(global, "totalUnits", totalUnits());
        money(global, "totalStockValue", totalValue());
        number(global, "totalMovements", scalar("select count(*) from stock_movements"));
        number(global, "unresolvedNotifications", scalar("select count(*) from notifications where not resolved"));
    }
    @Test void warehouseDashboardMatchesFixture() throws Exception {
        JsonNode local = read("/warehouse/" + source, manager);
        number(local, "warehouseId", source);
        number(local, "totalProducts", 2);
        number(local, "totalUnits", 50);
        money(local, "totalStockValue", new BigDecimal("500"));
        number(local, "todayEntries", 50);
        number(local, "todayExits", 0);
    }
    @Test void financialMatchesDatabase() throws Exception {
        JsonNode financial = read("/financial", manager);
        number(financial, "totalUnits", totalUnits());
        money(financial, "totalStockValue", totalValue());
    }
    @Test void financialChangesAfterExitAndAdjustment() throws Exception {
        BigDecimal before = totalValue();
        move(first, "exit", 4);
        move(second, "adjust", 10);
        money(read("/financial", admin), "totalStockValue", before.subtract(new BigDecimal("140")));
    }
    @Test void warehouseSummariesContainFixture() throws Exception {
        JsonNode rows = read("/warehouses", admin);
        assertTrue(rows.isArray());
        boolean found = false;
        for (JsonNode row : rows) if (row.path("warehouseId").asLong(-1) == source) {
            found = true;
            number(row, "totalUnits", 50);
            money(row, "totalStockValue", new BigDecimal("500"));
        }
        assertTrue(found, "Source warehouse missing");
    }
    @Test void categoriesMatchFixture() throws Exception {
        long category = scalar("select category_id from products where id=?", first);
        JsonNode rows = read("/categories", manager);
        assertTrue(rows.isArray());
        boolean found = false;
        for (JsonNode row : rows) if (row.path("categoryId").asLong(-1) == category) {
            found = true;
            number(row, "totalProducts", 2);
            number(row, "totalUnits", 50);
            money(row, "totalStockValue", new BigDecimal("500"));
        }
        assertTrue(found, "Fixture category missing");
    }
    @Test void employeeDashboardContainsNoFinancialFields() throws Exception {
        JsonNode result = read("/employee", employee);
        noFinancialFields(result);
        number(result, "totalUnits", totalUnits());
        read("/employee", admin);
        read("/employee", manager);
    }
    @Test void adminUserStatsAreRestricted() throws Exception {
        JsonNode a = read("/admin", admin);
        number(a, "totalUsers", scalar("select count(*) from users"));
        number(a, "activeUsers", scalar("select count(*) from users where active"));
        JsonNode m = read("/manager", manager);
        assertTrue(m.path("totalUsers").isMissingNode() || m.path("totalUsers").isNull());
        assertTrue(m.path("activeUsers").isMissingNode() || m.path("activeUsers").isNull());
        send(get(D + "/admin"), manager, null).andExpect(status().isForbidden());
        send(get(D + "/manager"), admin, null).andExpect(status().isForbidden());
    }
    @Test void stockStatusMatchesDatabase() throws Exception {
        JsonNode result = read("/stock-status", employee);
        number(result, "availableProducts", scalar("select count(*) from products where active and quantity>0"));
        number(result, "healthyProducts", scalar("select count(*) from products where active and quantity>min_stock"));
        number(result, "lowStockProducts", scalar("select count(*) from products where active and quantity>0 and quantity<=min_stock"));
        number(result, "outOfStockProducts", scalar("select count(*) from products where active and quantity=0"));
    }
    @Test void defaultChartHasSevenDays() throws Exception {
        JsonNode rows = read("/movements", employee);
        assertTrue(rows.isArray());
        assertEquals(7, rows.size());
        assertEquals(today().minusDays(6).toString(), rows.get(0).path("date").asText());
        assertEquals(today().toString(), rows.get(6).path("date").asText());
    }
    @Test void emptyHistoricalDaysAreZeroFilled() throws Exception {
        LocalDate from = today().minusDays(60);
        JsonNode rows = read("/movements" + period(from, from.plusDays(2)), admin);
        assertEquals(3, rows.size());
        for (int i=0;i<3;i++) {
            JsonNode row = rows.get(i);
            assertEquals(from.plusDays(i).toString(), row.path("date").asText());
            int numeric = 0;
            for (JsonNode field : row) if (field.isNumber()) { assertEquals(0, field.asLong()); numeric++; }
            assertEquals(4, numeric);
        }
    }
    @Test void warehouseChartReflectsEntriesExitsAndAdjustments() throws Exception {
        move(first, "exit", 4);
        move(second, "adjust", 10);
        JsonNode row = read("/warehouse/" + source + "/movements" + period(today(),today()), employee).get(0);
        number(row, "entries", 50);
        number(row, "exits", 4);
        number(row, "adjustments", 1);
    }
    @Test void transferExcludedFromGlobalExternalFlows() throws Exception {
        JsonNode before = read("", admin);
        long id = pending(admin);
        action(manager,id,"complete").andExpect(status().isOk());
        JsonNode after = read("", admin);
        for (String field : List.of("todayEntries", "todayExits", "totalUnits", "totalStockValue"))
            assertEquals(before.get(field), after.get(field), field);
        number(after, "totalMovements", before.get("totalMovements").asLong()+4);
        number(read("/warehouse/"+source,admin), "todayExits",17);
        number(read("/warehouse/"+destination,admin), "todayEntries",17);
    }
    @Test void transferStatsFollowTransitions() throws Exception {
        JsonNode before = read("/transfers", admin);
        long id = pending(manager);
        JsonNode pending = read("/transfers", admin);
        number(pending,"pendingTransfers",before.path("pendingTransfers").asLong()+1);
        action(admin,id,"complete").andExpect(status().isOk());
        JsonNode completed = read("/transfers", manager);
        number(completed,"pendingTransfers",before.path("pendingTransfers").asLong());
        number(completed,"completedTransfers",before.path("completedTransfers").asLong()+1);
    }
    @Test void notificationStatsMatchDatabase() throws Exception {
        move(first,"exit",26);
        JsonNode stats = read("/notifications", manager);
        number(stats,"totalNotifications",scalar("select count(*) from notifications"));
        number(stats,"unresolvedNotifications",scalar("select count(*) from notifications where not resolved"));
        number(stats,"resolvedNotifications",scalar("select count(*) from notifications where resolved"));
    }
    @Test void invalidPeriodsRejected() throws Exception {
        for (String query : List.of(period(today(),today().minusDays(1)), period(today().minusDays(91),today()), period(today(),today().plusDays(1)), "?startDate="+today(), "?startDate=invalid&endDate="+today()))
            for (String route : List.of("/global","/movements","/warehouse/"+source+"/movements"))
                send(get(D+route+query),admin,null).andExpect(status().isBadRequest());
    }
    @Test void maximumPeriodAccepted() throws Exception {
        assertEquals(91, read("/movements"+period(today().minusDays(90),today()),manager).size());
        JsonNode global = read("/global"+period(today(),today()),admin);
        assertEquals(1,global.path("dailyMovements").size());
    }
    @Test void missingWarehouseRejected() throws Exception {
        send(get(D+"/warehouse/"+Long.MAX_VALUE),admin,null).andExpect(status().isNotFound());
        send(get(D+"/warehouse/"+Long.MAX_VALUE+"/movements"),employee,null).andExpect(status().isNotFound());
    }
    @Test void employeeCannotReadManagementRoutes() throws Exception {
        for (String route : List.of("","/stats","/kpi","/global","/admin","/manager","/financial","/warehouses","/warehouse/"+source,"/categories","/transfers","/notifications"))
            send(get(D+route),employee,null).andExpect(status().isForbidden());
    }
    @Test void anonymousAndInvalidJwtRejected() throws Exception {
        for (String route : List.of("","/employee","/movements","/financial")) {
            send(get(D+route),null,null).andExpect(status().isUnauthorized());
            send(get(D+route),"Bearer invalid.jwt.token",null).andExpect(status().isUnauthorized());
        }
    }
}


