package com.stockflow.ai.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.DeserializationFeature;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.PropertyNamingStrategies;
import com.stockflow.ai.dto.ForecastContracts.AiRequest;
import com.stockflow.ai.dto.ForecastContracts.AiResponse;
import com.stockflow.ai.exception.AiForecastException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;

/** Service-to-service only. No JWT, client input URL, financial data, or secret forwarding to React. */
@Component
public class AiForecastClient {
    private static final int MAX_RESPONSE_BYTES = 8 * 1024 * 1024;
    private final boolean enabled;
    private final String baseUrl;
    private final String token;
    private final ObjectMapper wireMapper;
    private final HttpClient client;

    public AiForecastClient(
            ObjectMapper objectMapper,
            @Value("${stockflow.ai.enabled:false}") boolean enabled,
            @Value("${stockflow.ai.base-url:http://127.0.0.1:8090}") String baseUrl,
            @Value("${stockflow.ai.token:}") String token) {
        this.enabled = enabled;
        this.baseUrl = baseUrl;
        this.token = token;
        // Copy mapper: do not change the format of existing V6 controllers.
        this.wireMapper = objectMapper.copy()
                .setPropertyNamingStrategy(PropertyNamingStrategies.SNAKE_CASE)
                .enable(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES)
                .enable(DeserializationFeature.FAIL_ON_MISSING_CREATOR_PROPERTIES);
        this.client = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(3))
                .followRedirects(HttpClient.Redirect.NEVER)
                .build();
    }

    public void ensureAvailable() {
        if (!enabled || token == null || token.length() < 32 || !token.chars().allMatch(c -> c >= 33 && c <= 126)) {
            throw AiForecastException.unavailable();
        }
        endpoint(); // validate configuration without logging it
    }

    private URI endpoint() {
        try {
            URI base = URI.create(baseUrl);
            if (!("http".equals(base.getScheme()) || "https".equals(base.getScheme()))
                    || base.getHost() == null || base.getUserInfo() != null
                    || base.getQuery() != null || base.getFragment() != null
                    || !(base.getPath().isEmpty() || "/".equals(base.getPath()))) {
                throw new IllegalArgumentException();
            }
            return base.resolve("/internal/v1/forecast");
        } catch (IllegalArgumentException ex) {
            throw AiForecastException.unavailable();
        }
    }

    public AiResponse predict(AiRequest payload) {
        ensureAvailable();
        final String json;
        try {
            json = wireMapper.writeValueAsString(payload);
        } catch (JsonProcessingException ex) {
            throw AiForecastException.invalidResult();
        }

        HttpRequest request = HttpRequest.newBuilder(endpoint())
                .timeout(Duration.ofSeconds(15))
                .header("Content-Type", "application/json")
                .header("Accept", "application/json")
                .header("X-StockFlow-AI-Key", token)
                .POST(HttpRequest.BodyPublishers.ofString(json, StandardCharsets.UTF_8))
                .build();

        var responseFuture = client.sendAsync(request, info -> new BoundedBodySubscriber(MAX_RESPONSE_BYTES));
        try {
            // Wait for the entire bounded response, not just HTTP headers.
            HttpResponse<byte[]> response = responseFuture.get(15, TimeUnit.SECONDS);
            if (response.statusCode() == 401 || response.statusCode() == 403 || response.statusCode() >= 500) {
                throw AiForecastException.unavailable();
            }
            if (response.statusCode() != 200) throw AiForecastException.invalidResult();
            AiResponse result = wireMapper.readValue(response.body(), AiResponse.class);
            if (result == null) throw AiForecastException.invalidResult();
            return result;
        } catch (java.io.IOException ex) {
            throw AiForecastException.invalidResult();
        } catch (InterruptedException ex) {
            responseFuture.cancel(true);
            Thread.currentThread().interrupt();
            throw AiForecastException.unavailable();
        } catch (TimeoutException ex) {
            responseFuture.cancel(true);
            throw AiForecastException.unavailable();
        } catch (ExecutionException ex) {
            for (Throwable cause = ex; cause != null; cause = cause.getCause()) {
                if (cause instanceof BoundedBodySubscriber.ResponseTooLarge) throw AiForecastException.invalidResult();
            }
            throw AiForecastException.unavailable();
        }
    }
}
