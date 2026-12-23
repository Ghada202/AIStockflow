
package com.stockflow.integration;

import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;

import java.util.Map;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

class CategoryIT extends AbstractIntegrationTest {

    @Test
    void shouldCreateAndRetrieveCategory() throws Exception {

        String token = loginAsAdmin();
        Long id = createCategory(token);

        mockMvc.perform(
                        get("/api/categories/{id}", id)
                                .header("Authorization", bearer(token))
                )
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(id))
                .andExpect(jsonPath("$.active").value(true));
    }

    @Test
    void shouldRejectDuplicateCategory() throws Exception {

        String token = loginAsAdmin();

        String body = objectMapper.writeValueAsString(
                Map.of(
                        "name", uniqueName("Electronics"),
                        "description", "Electronic products"
                )
        );

        mockMvc.perform(
                        post("/api/categories")
                                .header("Authorization", bearer(token))
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(body)
                )
                .andExpect(status().isCreated());

        mockMvc.perform(
                        post("/api/categories")
                                .header("Authorization", bearer(token))
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(body)
                )
                .andExpect(status().isConflict());
    }

    @Test
    void shouldRejectEmptyCategoryName() throws Exception {

        String token = loginAsAdmin();

        mockMvc.perform(
                        post("/api/categories")
                                .header("Authorization", bearer(token))
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("{\"name\":\"\"}")
                )
                .andExpect(status().isBadRequest());
    }

    @Test
    void shouldArchiveAndRestoreCategory() throws Exception {

        String token = loginAsAdmin();
        Long id = createCategory(token);

        mockMvc.perform(
                        patch("/api/categories/{id}/archive", id)
                                .header("Authorization", bearer(token))
                )
                .andExpect(status().isNoContent());

        mockMvc.perform(
                        get("/api/categories/{id}", id)
                                .header("Authorization", bearer(token))
                )
                .andExpect(jsonPath("$.active").value(false));

        mockMvc.perform(
                        patch("/api/categories/{id}/restore", id)
                                .header("Authorization", bearer(token))
                )
                .andExpect(status().isNoContent());

        mockMvc.perform(
                        get("/api/categories/{id}", id)
                                .header("Authorization", bearer(token))
                )
                .andExpect(jsonPath("$.active").value(true));
    }
}
