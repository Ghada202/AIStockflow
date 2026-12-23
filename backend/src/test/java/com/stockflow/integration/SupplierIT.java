
package com.stockflow.integration;

import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;

import java.util.Map;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

class SupplierIT extends AbstractIntegrationTest {

    @Test
    void shouldCreateSupplier() throws Exception {

        String token = loginAsAdmin();

        String name = uniqueName("Supplier");

        String body = objectMapper.writeValueAsString(
                Map.of(
                        "name", name,
                        "contactName", "Ahmed",
                        "email", "supplier@example.com",
                        "phone", "+21620000000",
                        "address", "Tunis",
                        "taxNumber", "TEST123"
                )
        );

        mockMvc.perform(
                        post("/api/suppliers")
                                .header("Authorization", bearer(token))
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(body)
                )
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.name").value(name))
                .andExpect(jsonPath("$.active").value(true));
    }

    @Test
    void shouldReturnSuppliers() throws Exception {

        String token = loginAsAdmin();

        mockMvc.perform(
                        get("/api/suppliers")
                                .header("Authorization", bearer(token))
                )
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isArray());
    }

    @Test
    void shouldRejectInvalidSupplierEmail() throws Exception {

        String token = loginAsAdmin();

        String body = objectMapper.writeValueAsString(
                Map.of(
                        "name", "Invalid Supplier",
                        "email", "invalid-email"
                )
        );

        mockMvc.perform(
                        post("/api/suppliers")
                                .header("Authorization", bearer(token))
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(body)
                )
                .andExpect(status().isBadRequest());
    }
}
