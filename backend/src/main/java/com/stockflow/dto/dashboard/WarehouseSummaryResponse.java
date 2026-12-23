package com.stockflow.dto.dashboard;

import java.math.BigDecimal;

public record WarehouseSummaryResponse(

        Long warehouseId,
        String warehouseCode,
        String warehouseName,
        String city,
        boolean defaultWarehouse,

        Long totalProducts,
        Long totalUnits,
        BigDecimal totalStockValue,

        Long healthyProducts,
        Long lowStockProducts,
        Long outOfStockProducts,

        Long pendingTransfers

) {
}