
package com.stockflow.integration;

import com.fasterxml.jackson.databind.JsonNode;

import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;

import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

class StockMovementIT extends AbstractIntegrationTest {

    @Test
    void shouldPersistStockEntry() throws Exception {

        String token = loginAsAdmin();
        Long productId = createProduct(token);

        JsonNode movement = createMovement(
                token,
                productId,
                "IN",
                50,
                "Initial delivery"
        );

        assertEquals(0, movement.get("previousQuantity").asInt());
        assertEquals(50, movement.get("newQuantity").asInt());
        assertEquals(50, movement.get("quantity").asInt());

        mockMvc.perform(
                        get("/api/products/{id}", productId)
                                .header("Authorization", bearer(token))
                )
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.quantity").value(50));
    }

    @Test
    void shouldPersistStockExit() throws Exception {

        String token = loginAsAdmin();
        Long productId = createProduct(token);

        createMovement(
                token, productId, "IN", 50, "Delivery"
        );

        JsonNode movement = createMovement(
                token, productId, "OUT", 15, "Customer order"
        );

        assertEquals(50, movement.get("previousQuantity").asInt());
        assertEquals(35, movement.get("newQuantity").asInt());

        mockMvc.perform(
                        get("/api/products/{id}", productId)
                                .header("Authorization", bearer(token))
                )
                .andExpect(jsonPath("$.quantity").value(35));
    }

    @Test
    void shouldRejectInsufficientStockWithoutChangingData()
            throws Exception {

        String token = loginAsAdmin();
        Long productId = createProduct(token);

        createMovement(
                token, productId, "IN", 10, "Delivery"
        );

        String body = objectMapper.writeValueAsString(
                Map.of(
                        "productId", productId,
                        "type", "OUT",
                        "quantity", 100,
                        "reason", "Invalid exit"
                )
        );

        mockMvc.perform(
                        post("/api/movements")
                                .header("Authorization", bearer(token))
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(body)
                )
                .andExpect(status().isConflict());

        mockMvc.perform(
                        get("/api/products/{id}", productId)
                                .header("Authorization", bearer(token))
                )
                .andExpect(jsonPath("$.quantity").value(10));

        mockMvc.perform(
                        get("/api/movements/product/{id}", productId)
                                .header("Authorization", bearer(token))
                )
                .andExpect(jsonPath("$.totalElements").value(1));
    }

    @Test
    void shouldAdjustPhysicalStock() throws Exception {

        String token = loginAsAdmin();
        Long productId = createProduct(token);

        createMovement(
                token, productId, "IN", 20, "Delivery"
        );

        JsonNode movement = createMovement(
                token,
                productId,
                "ADJUSTMENT",
                3,
                "Physical inventory correction"
        );

        assertEquals(20, movement.get("previousQuantity").asInt());
        assertEquals(3, movement.get("newQuantity").asInt());
        assertEquals(17, movement.get("quantity").asInt());

        mockMvc.perform(
                        get("/api/products/{id}", productId)
                                .header("Authorization", bearer(token))
                )
                .andExpect(jsonPath("$.quantity").value(3))
                .andExpect(jsonPath("$.stockStatus").value("LOW_STOCK"));
    }

    @Test
    void shouldRejectMovementWithoutProductId() throws Exception {

        String token = loginAsAdmin();

        String body = objectMapper.writeValueAsString(
                Map.of(
                        "type", "IN",
                        "quantity", 50,
                        "reason", "Missing product ID"
                )
        );

        mockMvc.perform(
                        post("/api/movements")
                                .header("Authorization", bearer(token))
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(body)
                )
                .andExpect(status().isBadRequest());
    }

    @Test
    void shouldReturnMovementHistory() throws Exception {

        String token = loginAsAdmin();
        Long productId = createProduct(token);

        createMovement(
                token, productId, "IN", 50, "Delivery"
        );

        createMovement(
                token, productId, "OUT", 10, "Sale"
        );

        mockMvc.perform(
                        get("/api/movements/product/{id}", productId)
                                .header("Authorization", bearer(token))
                )
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(2));
    }
}
