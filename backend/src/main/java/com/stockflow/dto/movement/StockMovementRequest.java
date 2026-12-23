package com.stockflow.dto.movement;
import com.stockflow.enums.MovementType;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

public record StockMovementRequest(

        @NotNull(message = "Product ID is required")
        @Positive
        Long productId,

        @NotNull(message = "Movement type is required")
        MovementType type,

        @NotNull(message = "Quantity is required")
        @PositiveOrZero
        Integer quantity,

        @Size(max = 1000)
        String reason,

        @Positive(message = "Warehouse ID must be positive")
        Long warehouseId

) {

        // Compatibility with existing Java code and tests
        public StockMovementRequest(
                Long productId,
                MovementType type,
                Integer quantity,
                String reason
        ) {

                this(
                        productId,
                        type,
                        quantity,
                        reason,
                        null
                );
        }

        @AssertTrue(
                message = "IN and OUT quantities must be positive"
        )
        public boolean isValidMovementQuantity() {

                if (type == null || quantity == null) {
                        return true;
                }

                if (type == MovementType.ADJUSTMENT) {
                        return quantity >= 0;
                }

                return quantity > 0;
        }

        @AssertTrue(
                message = "Adjustment reason is required"
        )
        public boolean isValidAdjustmentReason() {

                if (type != MovementType.ADJUSTMENT) {
                        return true;
                }

                return reason != null && !reason.isBlank();
        }
}