
package com.stockflow.integration;

import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;

import java.util.Map;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

class UserIT extends AbstractIntegrationTest {

    @Test
    void shouldReturnCurrentUser() throws Exception {

        String token = loginAsAdmin();

        mockMvc.perform(
                        get("/api/users/me")
                                .header("Authorization", bearer(token))
                )
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email")
                        .value("admin@test.stockflow.tn"))
                .andExpect(jsonPath("$.role").value("ROLE_ADMIN"))
                .andExpect(jsonPath("$.active").value(true));
    }

    @Test
    void shouldCreateEmployee() throws Exception {

        String token = loginAsAdmin();

        String email = uniqueName("employee")
                + "@example.com";

        String body = objectMapper.writeValueAsString(
                Map.of(
                        "fullName", "Test Employee",
                        "email", email,
                        "password", "Employee123!",
                        "role", "ROLE_EMPLOYEE"
                )
        );

        mockMvc.perform(
                        post("/api/users")
                                .header("Authorization", bearer(token))
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(body)
                )
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.email").value(email))
                .andExpect(jsonPath("$.role").value("ROLE_EMPLOYEE"))
                .andExpect(jsonPath("$.active").value(true))
                .andExpect(jsonPath("$.passwordHash").doesNotExist());
    }

    @Test
    void shouldReturnUsers() throws Exception {

        String token = loginAsAdmin();

        mockMvc.perform(
                        get("/api/users")
                                .header("Authorization", bearer(token))
                )
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isArray());
    }
}
