package com.stockflow.ai.controller;

import com.stockflow.ai.dto.ForecastContracts.StockForecastResponse;
import com.stockflow.ai.exception.AiForecastException;
import com.stockflow.ai.service.StockForecastService;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.web.bind.annotation.*;

import java.util.Set;

@RestController
@RequestMapping("/api/ai/stock-forecast")
@PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'EMPLOYEE')")
public class StockForecastController {
    private static final Set<String> OPERATIONAL_ROLES = Set.of("ROLE_ADMIN", "ROLE_MANAGER", "ROLE_EMPLOYEE");
    private final StockForecastService service;

    public StockForecastController(StockForecastService service) {
        this.service = service;
    }

    /**
     * All operational roles can view quantities, never prices/profits.
     * This follows V6's warehouse/sales read access model; if the project
     * applies per-warehouse ACLs, enforce that existing ACL here as well.
     */
    @GetMapping
    public ResponseEntity<StockForecastResponse> forecast(
            @RequestParam("warehouseId") long warehouseId,
            @RequestParam(value = "productId", required = false) Long productId,
            @RequestParam(value = "horizonDays", defaultValue = "30") int horizonDays,
            Authentication authentication) {

        // Defense in depth if a misconfigured deployment disables method security.
        if (authentication == null || !authentication.isAuthenticated()
                || authentication instanceof AnonymousAuthenticationToken) {
            throw new AiForecastException(HttpStatus.UNAUTHORIZED, "AUTH_REQUIRED", "Authentication required.");
        }
        if (authentication.getAuthorities().stream().noneMatch(a -> OPERATIONAL_ROLES.contains(a.getAuthority()))) {
            throw new AiForecastException(HttpStatus.FORBIDDEN, "FORECAST_FORBIDDEN", "Forecast access denied.");
        }
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
                .body(service.forecast(warehouseId, productId, horizonDays));
    }
}
