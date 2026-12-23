package com.stockflow.dto.dashboard;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public record GlobalDashboardResponse(

        Long totalWarehouses,
        Long activeWarehouses,
        Long archivedWarehouses,

        Long totalProducts,
        Long totalCategories,
        Long totalSuppliers,

        Long totalUnits,
        BigDecimal totalStockValue,

        Long totalUsers,
        Long activeUsers,

        Long totalMovements,
        Long todayEntries,
        Long todayExits,

        Long unresolvedNotifications,
        Long localLowStockAlerts,
        Long localOutOfStockAlerts,

        StockStatusResponse stockStatus,
        TransferStatsResponse transferStats,

        List<WarehouseSummaryResponse> warehouses,
        List<CategoryStockResponse> categoryStocks,
        List<DailyMovementResponse> dailyMovements,

        Instant generatedAt

) {
}