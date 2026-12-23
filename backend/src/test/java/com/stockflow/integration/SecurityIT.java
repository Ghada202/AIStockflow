
package com.stockflow.integration;

import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;

import java.util.Map;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

class SecurityIT extends AbstractIntegrationTest {

    private String createEmployeeToken() throws Exception {

        String adminToken = loginAsAdmin();

        String email = uniqueName("employee")
                + "@example.com";

        String password = "Employee123!";

        String body = objectMapper.writeValueAsString(
                Map.of(
                        "fullName", "Security Test Employee",
                        "email", email,
                        "password", password,
                        "role", "ROLE_EMPLOYEE"
                )
        );

        mockMvc.perform(
                        post("/api/users")
                                .header("Authorization", bearer(adminToken))
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(body)
                )
                .andExpect(status().isCreated());

        return login(email, password);
    }

    @Test
    void shouldRejectInvalidJwt() throws Exception {

        mockMvc.perform(
                        get("/api/products")
                                .header("Authorization", "Bearer invalid-token")
                )
                .andExpect(status().isUnauthorized());
    }

    @Test
    void shouldAllowEmployeeToReadProducts() throws Exception {

        String token = createEmployeeToken();

        mockMvc.perform(
                        get("/api/products")
                                .header("Authorization", bearer(token))
                )
                .andExpect(status().isOk());
    }

    @Test
    void shouldPreventEmployeeFromCreatingCategory()
            throws Exception {

        String token = createEmployeeToken();

        String body = objectMapper.writeValueAsString(
                Map.of("name", uniqueName("Forbidden"))
        );

        mockMvc.perform(
                        post("/api/categories")
                                .header("Authorization", bearer(token))
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(body)
                )
                .andExpect(status().isForbidden());
    }

    @Test
    void shouldPreventEmployeeFromAccessingUsers()
            throws Exception {

        String token = createEmployeeToken();

        mockMvc.perform(
                        get("/api/users")
                                .header("Authorization", bearer(token))
                )
                .andExpect(status().isForbidden());
    }

    @Test
    void shouldPreventEmployeeFromAccessingDashboard()
            throws Exception {

        String token = createEmployeeToken();

        mockMvc.perform(
                        get("/api/dashboard")
                                .header("Authorization", bearer(token))
                )
                .andExpect(status().isForbidden());
    }

    @Test
    void shouldPreventEmployeeFromAccessingNotifications()
            throws Exception {

        String token = createEmployeeToken();

        mockMvc.perform(
                        get("/api/notifications")
                                .header("Authorization", bearer(token))
                )
                .andExpect(status().isForbidden());
    }

    @Test
    void shouldPreventEmployeeFromAdjustingStock()
            throws Exception {

        String adminToken = loginAsAdmin();
        Long productId = createProduct(adminToken);

        String employeeToken = createEmployeeToken();

        String body = objectMapper.writeValueAsString(
                Map.of(
                        "productId", productId,
                        "type", "ADJUSTMENT",
                        "quantity", 10,
                        "reason", "Forbidden adjustment"
                )
        );

        mockMvc.perform(
                        post("/api/movements")
                                .header("Authorization", bearer(employeeToken))
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(body)
                )
                .andExpect(status().isForbidden());
    }

    @Test
    void shouldAllowEmployeeStockEntryAndExit()
            throws Exception {

        String adminToken = loginAsAdmin();
        Long productId = createProduct(adminToken);

        String employeeToken = createEmployeeToken();

        createMovement(
                employeeToken, productId, "IN", 20, "Delivery"
        );

        createMovement(
                employeeToken, productId, "OUT", 5, "Sale"
        );

        mockMvc.perform(
                        get("/api/products/{id}", productId)
                                .header("Authorization", bearer(employeeToken))
                )
                .andExpect(jsonPath("$.quantity").value(15));
    }
}
