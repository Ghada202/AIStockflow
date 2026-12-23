package com.stockflow.dto.dashboard;

import java.time.Instant;
import java.util.List;

public record EmployeeDashboardResponse(

        Long activeWarehouses,
        Long totalProducts,
        Long totalUnits,

        Long availableProducts,
        Long healthyProducts,
        Long lowStockProducts,
        Long outOfStockProducts,

        Long todayEntries,
        Long todayExits,

        List<WarehouseStockSummary> warehouses,
        List<DailyMovementResponse> dailyMovements,

        Instant generatedAt

) {

    public record WarehouseStockSummary(

            Long warehouseId,
            String warehouseCode,
            String warehouseName,

            Long totalProducts,
            Long totalUnits,

            Long lowStockProducts,
            Long outOfStockProducts

    ) {
    }
}