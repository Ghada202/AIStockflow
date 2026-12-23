package com.stockflow.controller;

import com.stockflow.dto.dashboard.*;
import com.stockflow.dto.warehouse.WarehouseDashboardResponse;
import com.stockflow.dto.notification.NotificationStatsResponse;
import com.stockflow.exception.BusinessException;
import com.stockflow.service.DashboardService;
import com.stockflow.service.NotificationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import jakarta.validation.constraints.Positive;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;

@RestController
@RequestMapping("/api/dashboard")
@RequiredArgsConstructor
@Validated
@Tag(name = "Dashboard", description = "StockFlow V5 inventory analytics")
@SecurityRequirement(name = "bearerAuth")
@ApiResponse(responseCode = "401", description = "Authentication required")
@ApiResponse(responseCode = "403", description = "Insufficient permissions")
public class DashboardController {
    private final DashboardService dashboardService;
    private final NotificationService notificationService;
    private static final String MANAGEMENT = "hasAnyRole('ADMIN','MANAGER')";
    private static final String ALL = "hasAnyRole('ADMIN','MANAGER','EMPLOYEE')";
    private static final ZoneId ZONE = ZoneId.of("Africa/Tunis");

    @GetMapping({"", "/stats", "/kpi"})
    @PreAuthorize(MANAGEMENT)
    @Operation(summary = "Legacy dashboard and current KPIs")
    public DashboardResponse getDashboard() {
        return dashboardService.getDashboard();
    }

    @GetMapping("/global")
    @PreAuthorize(MANAGEMENT)
    @Operation(summary = "Global dashboard; dates filter daily movements only")
    public GlobalDashboardResponse getGlobalDashboard(
            @RequestParam(name = "startDate", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(name = "endDate", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        DateRange range = range(from, to);
        return dashboardService.getGlobalDashboard(range.from(), range.to());
    }

    @GetMapping("/admin")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Administrator dashboard")
    public GlobalDashboardResponse getAdminDashboard() {
        return dashboardService.getAdminDashboard();
    }

    @GetMapping("/manager")
    @PreAuthorize("hasRole('MANAGER')")
    @Operation(summary = "Manager dashboard")
    public GlobalDashboardResponse getManagerDashboard() {
        return dashboardService.getManagerDashboard();
    }

    @GetMapping("/employee")
    @PreAuthorize(ALL)
    @Operation(summary = "Operational dashboard without financial values")
    public EmployeeDashboardResponse getEmployeeDashboard() {
        return dashboardService.getEmployeeDashboard();
    }

    @GetMapping("/warehouse/{id}")
    @PreAuthorize(MANAGEMENT)
    @Operation(summary = "Current warehouse dashboard")
    public WarehouseDashboardResponse getWarehouseDashboard(@PathVariable("id") @Positive Long id) {
        return dashboardService.getWarehouseDashboard(id);
    }

    @GetMapping("/warehouses")
    @PreAuthorize(MANAGEMENT)
    @Operation(summary = "Compare active warehouses")
    public List<WarehouseSummaryResponse> getWarehouseSummaries() {
        return dashboardService.getWarehouseSummaries();
    }

    @GetMapping("/stock-status")
    @PreAuthorize(ALL)
    @Operation(summary = "Global stock availability without prices")
    public StockStatusResponse getStockStatus() {
        return dashboardService.getStockStatus();
    }

    @GetMapping("/categories")
    @PreAuthorize(MANAGEMENT)
    @Operation(summary = "Current category stock statistics")
    public List<CategoryStockResponse> getCategoryStocks() {
        return dashboardService.getCategoryStocks();
    }

    @GetMapping("/financial")
    @PreAuthorize(MANAGEMENT)
    @Operation(summary = "Current inventory valuation, not revenue or profit")
    public FinancialResponse getFinancial() {
        DashboardResponse stats = dashboardService.getDashboard();
        return new FinancialResponse(stats.totalStockValue(), stats.totalUnits());
    }

    @GetMapping("/transfers")
    @PreAuthorize(MANAGEMENT)
    @Operation(summary = "Transfer totals and today's completions")
    public TransferStatsResponse getTransferStats() {
        return dashboardService.getTransferStats();
    }

    @GetMapping("/notifications")
    @PreAuthorize(MANAGEMENT)
    @Operation(summary = "Current notification statistics")
    public NotificationStatsResponse getNotificationStats() {
        return notificationService.getStats();
    }

    @GetMapping("/movements")
    @PreAuthorize(ALL)
    @Operation(summary = "Daily global movements, excluding internal transfers from entries and exits")
    public List<DailyMovementResponse> getDailyMovements(
            @RequestParam(name = "startDate", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(name = "endDate", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        DateRange range = range(from, to);
        return dashboardService.getDailyMovements(range.from(), range.to());
    }

    @GetMapping("/warehouse/{id}/movements")
    @PreAuthorize(ALL)
    @Operation(summary = "Daily local movements including internal transfers")
    public List<DailyMovementResponse> getWarehouseDailyMovements(
            @PathVariable("id") @Positive Long id,
            @RequestParam(name = "startDate", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(name = "endDate", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        DateRange range = range(from, to);
        return dashboardService.getWarehouseDailyMovements(id, range.from(), range.to());
    }

    private DateRange range(LocalDate from, LocalDate to) {
        if (from == null && to == null) {
            LocalDate today = LocalDate.now(ZONE);
            return new DateRange(today.minusDays(6), today);
        }
        if (from == null || to == null) {
            throw new BusinessException("Both startDate and endDate are required");
        }
        // The service validates ordering, future dates and the 91-day limit.
        return new DateRange(from, to);
    }

    private record DateRange(LocalDate from, LocalDate to) {}
    public record FinancialResponse(java.math.BigDecimal totalStockValue, Long totalUnits) {}
}
