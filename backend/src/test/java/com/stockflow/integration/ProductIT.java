
package com.stockflow.integration;

import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;

import java.util.Map;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

class ProductIT extends AbstractIntegrationTest {

    @Test
    void shouldCreateProductWithZeroStock() throws Exception {

        String token = loginAsAdmin();
        Long productId = createProduct(token);

        mockMvc.perform(
                        get("/api/products/{id}", productId)
                                .header("Authorization", bearer(token))
                )
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.quantity").value(0))
                .andExpect(jsonPath("$.minStock").value(5))
                .andExpect(jsonPath("$.stockStatus")
                        .value("OUT_OF_STOCK"))
                .andExpect(jsonPath("$.active").value(true));
    }

    @Test
    void shouldRejectDuplicateSku() throws Exception {

        String token = loginAsAdmin();
        Long categoryId = createCategory(token);

        String body = objectMapper.writeValueAsString(
                Map.of(
                        "sku", uniqueName("PRD"),
                        "name", "Test Product",
                        "purchasePrice", 25,
                        "sellingPrice", 40,
                        "minStock", 5,
                        "categoryId", categoryId
                )
        );

        mockMvc.perform(
                        post("/api/products")
                                .header("Authorization", bearer(token))
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(body)
                )
                .andExpect(status().isCreated());

        mockMvc.perform(
                        post("/api/products")
                                .header("Authorization", bearer(token))
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(body)
                )
                .andExpect(status().isConflict());
    }

    @Test
    void shouldRejectNegativePurchasePrice() throws Exception {

        String token = loginAsAdmin();
        Long categoryId = createCategory(token);

        String body = objectMapper.writeValueAsString(
                Map.of(
                        "sku", uniqueName("PRD"),
                        "name", "Invalid Product",
                        "purchasePrice", -25,
                        "sellingPrice", 40,
                        "minStock", 5,
                        "categoryId", categoryId
                )
        );

        mockMvc.perform(
                        post("/api/products")
                                .header("Authorization", bearer(token))
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(body)
                )
                .andExpect(status().isBadRequest());
    }

    @Test
    void shouldRejectArchivingProductWithStock() throws Exception {

        String token = loginAsAdmin();
        Long productId = createProduct(token);

        createMovement(
                token, productId, "IN", 20, "Delivery"
        );

        mockMvc.perform(
                        patch("/api/products/{id}/archive", productId)
                                .header("Authorization", bearer(token))
                )
                .andExpect(status().isBadRequest());

        mockMvc.perform(
                        get("/api/products/{id}", productId)
                                .header("Authorization", bearer(token))
                )
                .andExpect(jsonPath("$.active").value(true))
                .andExpect(jsonPath("$.quantity").value(20));
    }
}
