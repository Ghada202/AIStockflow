package com.stockflow.controller;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import java.util.Map;
import io.swagger.v3.oas.annotations.tags.Tag;
@RestController
@Tag(name = "Health")
public class HealthController {

    @GetMapping("/")
    public String home() {
        return "Welcome to StockFlow API";
    }

    @GetMapping("/api/health")
    public Map<String, String> health() {
        return Map.of(
                "application", "StockFlow",
                "status", "UP"
        );
    }
}
