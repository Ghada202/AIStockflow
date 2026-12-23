package com.stockflow.ai.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.stockflow.ai.dto.ForecastContracts.*;
import com.stockflow.ai.exception.AiForecastException;
import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;

import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.concurrent.atomic.AtomicReference;

import static org.junit.jupiter.api.Assertions.*;

class AiForecastClientTest {
    private static final String TEST_KEY = "0123456789abcdef0123456789abcdef"; // fixture ONLY

    @Test
    void wireContractRoundTripWithLocalHttpServer() throws Exception {
        ObjectMapper mapper = new ObjectMapper();
        AtomicReference<JsonNode> body = new AtomicReference<>();
        AtomicReference<String> auth = new AtomicReference<>();
        HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/internal/v1/forecast", exchange -> {
            try {
                auth.set(exchange.getRequestHeaders().getFirst("X-StockFlow-AI-Key"));
                body.set(mapper.readTree(exchange.getRequestBody()));
                byte[] payload = """
                        {"warehouse_id":1,"as_of_date":"2026-12-17","horizon_days":7,"model_version":"7.1.0","results":[
                        {"product_id":10,"on_hand":15,"minimum_stock":5,"history_days":0,"nonzero_days":0,
                        "model":null,"expected_demand":null,"projected_stock":null,"estimated_stockout_date":null,
                        "suggested_reorder":null,"validation_mae_daily":null,"validation_mae_weekly":null,
                        "validation_folds":0,"risk":"INSUFFICIENT_HISTORY","history":[],"forecast":[]}]}
                        """.getBytes(StandardCharsets.UTF_8);
                exchange.getResponseHeaders().set("Content-Type", "application/json");
                exchange.sendResponseHeaders(200, payload.length);
                try (var output = exchange.getResponseBody()) { output.write(payload); }
            } finally {
                exchange.close();
            }
        });
        server.start();
        try {
            var client = new AiForecastClient(mapper, true,
                    "http://127.0.0.1:" + server.getAddress().getPort(), TEST_KEY);
            var request = new AiRequest(1, "2026-12-17", 7,
                    List.of(new AiProductInput(10, 15, 5, null, List.of())));
            var response = client.predict(request);
            assertEquals(TEST_KEY, auth.get());
            assertEquals(1, body.get().get("warehouse_id").asInt());
            assertEquals(10, body.get().get("products").get(0).get("product_id").asInt());
            assertTrue(body.get().get("products").get(0).get("first_sale_date").isNull());
            assertFalse(body.get().has("warehouseId"));
            assertTrue(mapper.valueToTree(request).has("warehouseId"),
                    "The application's shared ObjectMapper must remain unchanged");
            assertEquals(Risk.INSUFFICIENT_HISTORY, response.results().getFirst().risk());
            ForecastResponseAssembler.validateBatch(request, response);
        } finally {
            server.stop(0);
        }
    }

    @Test
    void disabledFeatureFailsClosed() {
        var client = new AiForecastClient(new ObjectMapper(), false, "http://127.0.0.1:8090", TEST_KEY);
        var ex = assertThrows(AiForecastException.class, client::ensureAvailable);
        assertEquals(HttpStatus.SERVICE_UNAVAILABLE, ex.status());
    }
}
