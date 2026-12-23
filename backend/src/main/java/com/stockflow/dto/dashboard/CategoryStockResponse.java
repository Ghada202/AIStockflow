package com.stockflow.dto.dashboard;

import java.math.BigDecimal;

public record CategoryStockResponse(

        Long categoryId,
        String categoryName,
        Long totalProducts,
        Long totalUnits,
        BigDecimal totalStockValue

) {
}