package com.stockflow.dto.warehouse;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

public record WarehouseStockAdjustmentRequest(

        @NotNull(message = "Product ID is required")
        @Positive(message = "Product ID must be positive")
        Long productId,

        @NotNull(message = "Target quantity is required")
        @PositiveOrZero(
                message = "Target quantity cannot be negative"
        )
        Integer targetQuantity,

        @NotBlank(message = "Adjustment reason is required")
        @Size(
                max = 1000,
                message = "Reason must not exceed 1000 characters"
        )
        String reason

) {
}