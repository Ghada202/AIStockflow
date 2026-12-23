package org.example.stock.dto.dashboard;
import java.math.BigDecimal;

public record DashboardResponse(

        Long totalProducts,
        Long totalCategories,
        Long totalSuppliers,
        Long totalUnits,
        BigDecimal totalStockValue,
        Long availableProducts,
        Long lowStockProducts,
        Long outOfStockProducts,
        Long totalMovements,
        Long todayEntries,
        Long todayExits,
        Long unresolvedNotifications

) {}