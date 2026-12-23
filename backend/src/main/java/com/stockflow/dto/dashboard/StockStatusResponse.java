package com.stockflow.dto.dashboard;

public record StockStatusResponse(

        Long availableProducts,
        Long healthyProducts,
        Long lowStockProducts,
        Long outOfStockProducts

) {
}