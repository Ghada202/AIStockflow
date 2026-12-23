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
class StockTransferIT {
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
    private long scalar(String sql, Object... args) { return jdbc.queryForObject(sql, Long.class, args); }
    private long local(long warehouse, long product) {
        return scalar("select coalesce(sum(quantity),0) from warehouse_stocks where warehouse_id=? and product_id=?", warehouse, product);
    }
    private void assertStock(long product, long from, long to, long global) {
        assertEquals(from, local(source, product));
        assertEquals(to, local(destination, product));
        assertEquals(global, scalar("select quantity from products where id=?", product));
        assertEquals(global, scalar("select coalesce(sum(quantity),0) from warehouse_stocks where product_id=?", product));
    }
    private void unchanged() { assertStock(first,30,0,30); assertStock(second,20,0,20); }
    private long movements(long id) { return scalar("select count(*) from stock_movements where transfer_id=?", id); }
    private void state(long id, String expected) {
        assertEquals(expected, jdbc.queryForObject("select status from stock_transfers where id=?", String.class,id));
    }
    private long transferCount() { return scalar("select count(*) from stock_transfers"); }
    private void assertMovement(long id, long product, long warehouse, String type, int quantity, int before, int after) {
        assertEquals(1, scalar("""
                select count(*) from stock_movements where transfer_id=? and product_id=? and warehouse_id=?
                and type=? and quantity=? and previous_quantity=? and new_quantity=?
                """, id,product,warehouse,type,quantity,before,after));
    }

    @Test void pendingDoesNotMoveStock() throws Exception {
        long id = pending(admin); unchanged(); state(id,"PENDING"); assertEquals(0,movements(id));
        send(get(TRANSFERS+"/"+id),manager,null).andExpect(status().isOk())
                .andExpect(jsonPath("$.items.length()").value(2)).andExpect(jsonPath("$.totalQuantity").value(17));
    }
    @Test void completeMultiProductTransfer() throws Exception {
        long id = pending(admin);
        action(manager,id,"complete").andExpect(status().isOk()).andExpect(jsonPath("$.status").value("COMPLETED"))
                .andExpect(jsonPath("$.completedAt").isNotEmpty());
        state(id,"COMPLETED"); assertStock(first,20,10,30); assertStock(second,13,7,20);
        assertEquals(4,movements(id));
        assertMovement(id,first,source,"OUT",10,30,20);
        assertMovement(id,first,destination,"IN",10,0,10);
        assertMovement(id,second,source,"OUT",7,20,13);
        assertMovement(id,second,destination,"IN",7,0,7);
    }
    @Test void managerCreatesAndAdminCompletes() throws Exception {
        long id=pending(manager); action(admin,id,"complete").andExpect(status().isOk());
        assertStock(first,20,10,30); assertStock(second,13,7,20);
    }
    @Test void cancelDoesNotMoveStock() throws Exception {
        long id=pending(manager); action(admin,id,"cancel").andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CANCELLED")).andExpect(jsonPath("$.cancelledAt").isNotEmpty());
        state(id,"CANCELLED"); unchanged(); assertEquals(0,movements(id));
    }
    @Test void cannotCompleteTwice() throws Exception {
        long id=pending(admin); action(admin,id,"complete").andExpect(status().isOk());
        action(admin,id,"complete").andExpect(status().isBadRequest());
        assertStock(first,20,10,30); assertStock(second,13,7,20); assertEquals(4,movements(id));
    }
    @Test void cannotCancelCompleted() throws Exception {
        long id=pending(admin); action(admin,id,"complete").andExpect(status().isOk());
        action(manager,id,"cancel").andExpect(status().isBadRequest()); state(id,"COMPLETED"); assertEquals(4,movements(id));
    }
    @Test void cannotCompleteCancelled() throws Exception {
        long id=pending(admin); action(admin,id,"cancel").andExpect(status().isOk());
        action(admin,id,"complete").andExpect(status().isBadRequest()); state(id,"CANCELLED"); unchanged(); assertEquals(0,movements(id));
    }
    @Test void cannotCancelTwice() throws Exception {
        long id=pending(admin); action(admin,id,"cancel").andExpect(status().isOk());
        action(admin,id,"cancel").andExpect(status().isBadRequest()); unchanged(); assertEquals(0,movements(id));
    }
    @Test void insufficientAtCreation() throws Exception {
        long before=transferCount();
        createTransfer(admin,request(source,destination,List.of(item(first,31)))).andExpect(status().isConflict());
        assertEquals(before,transferCount()); unchanged();
    }
    @Test void insufficientAtCompletionRollsBackAllItems() throws Exception {
        long id=pending(admin);
        // Deplete the second product after creation; the first item remains feasible.
        send(post("/api/warehouse-stocks/warehouse/"+source+"/exit"),employee,
                Map.of("productId",second,"quantity",15,"reason","Concurrent demand" )).andExpect(status().isCreated());
        action(manager,id,"complete").andExpect(status().isConflict());
        state(id,"PENDING"); assertStock(first,30,0,30); assertStock(second,5,0,5);
        assertEquals(0,movements(id));
        assertEquals(0,scalar("select count(*) from warehouse_stocks where warehouse_id=? and product_id in (?,?)",destination,first,second));
    }
    @Test void rejectsSameWarehouse() throws Exception {
        createTransfer(admin,request(source,source,List.of(item(first,1)))).andExpect(status().isBadRequest()); unchanged();
    }
    @Test void rejectsDuplicateProducts() throws Exception {
        createTransfer(admin,request(source,destination,List.of(item(first,1),item(first,2)))).andExpect(status().isBadRequest()); unchanged();
    }
    @Test void rejectsInvalidQuantitiesAndEmptyItems() throws Exception {
        long before=transferCount();
        for(int q:new int[]{0,-1}) createTransfer(admin,request(source,destination,List.of(item(first,q)))).andExpect(status().isBadRequest());
        createTransfer(admin,request(source,destination,List.of())).andExpect(status().isBadRequest());
        assertEquals(before,transferCount()); unchanged();
    }
    @Test void missingWarehouseRejected() throws Exception {
        createTransfer(admin,request(source,Long.MAX_VALUE,List.of(item(first,1)))).andExpect(status().isNotFound()); unchanged();
    }
    @Test void missingTransferRejected() throws Exception {
        send(get(TRANSFERS+"/"+Long.MAX_VALUE),admin,null).andExpect(status().isNotFound());
        action(admin,Long.MAX_VALUE,"complete").andExpect(status().isNotFound());
    }
    @Test void employeeCannotCreateReadOrMutate() throws Exception {
        long id=pending(admin);
        createTransfer(employee,validRequest()).andExpect(status().isForbidden());
        for(String path:List.of("","/"+id,"/history","/count","/status/PENDING"))
            send(get(TRANSFERS+path),employee,null).andExpect(status().isForbidden());
        action(employee,id,"complete").andExpect(status().isForbidden());
        action(employee,id,"cancel").andExpect(status().isForbidden());
        state(id,"PENDING"); unchanged(); assertEquals(0,movements(id));
    }
    @Test void anonymousAndInvalidJwtRejected() throws Exception {
        createTransfer(null,validRequest()).andExpect(status().isUnauthorized());
        createTransfer("Bearer invalid-token",validRequest()).andExpect(status().isUnauthorized()); unchanged();
    }
    @Test void referenceSearchAndHistory() throws Exception {
        long id=pending(admin);
        String ref=response(send(get(TRANSFERS+"/"+id),admin,null).andExpect(status().isOk())).get("reference").asText();
        send(get(TRANSFERS+"/reference/{reference}",ref),manager,null).andExpect(status().isOk()).andExpect(jsonPath("$.id").value(id));
        send(get(TRANSFERS+"/search").param("reference",ref),manager,null).andExpect(status().isOk()).andExpect(jsonPath("$.id").value(id));
        send(get(TRANSFERS+"/warehouse/"+source),manager,null).andExpect(status().isOk()).andExpect(jsonPath("$.content[0].id").value(id));
    }
    @Test void statusCountsFollowTransitions() throws Exception {
        long before=scalar("select count(*) from stock_transfers where status='PENDING'");
        long id=pending(admin);
        send(get(TRANSFERS+"/count/pending"),manager,null).andExpect(status().isOk()).andExpect(content().string(Long.toString(before+1)));
        action(manager,id,"cancel").andExpect(status().isOk());
        send(get(TRANSFERS+"/count/pending"),admin,null).andExpect(status().isOk()).andExpect(content().string(Long.toString(before)));
    }
    @Test void archivedDestinationRejected() throws Exception {
        send(patch(BASE+"/"+destination+"/archive"),admin,null).andExpect(status().isNoContent());
        createTransfer(admin,validRequest()).andExpect(status().is4xxClientError()); unchanged();
    }
}
