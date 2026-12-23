package com.stockflow.dto.warehouse;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;

public record WarehouseMinStockRequest(

        @NotNull(message = "Minimum stock is required")
        @PositiveOrZero(
                message = "Minimum stock cannot be negative"
        )
        Integer minStock

) {
}