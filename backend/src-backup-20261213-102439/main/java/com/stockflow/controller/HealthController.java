package org.example.stock.controller;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import java.util.Map;

@RestController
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