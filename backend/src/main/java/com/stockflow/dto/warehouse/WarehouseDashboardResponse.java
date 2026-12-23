package com.stockflow.dto.warehouse;

import java.math.BigDecimal;

public record WarehouseDashboardResponse(

        Long warehouseId,
        String warehouseCode,
        String warehouseName,

        Long totalProducts,
        Long totalUnits,
        BigDecimal totalStockValue,

        Long availableProducts,
        Long healthyProducts,
        Long lowStockProducts,
        Long outOfStockProducts,

        Long pendingTransfers,
        Long completedTransfers,
        Long cancelledTransfers,

        Long todayEntries,
        Long todayExits

) {
}