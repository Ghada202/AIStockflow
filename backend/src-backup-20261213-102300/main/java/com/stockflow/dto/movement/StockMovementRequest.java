package org.example.stock.dto.movement;

import jakarta.validation.constraints.*;
import org.example.stock.enums.MovementType;

public record StockMovementRequest(

        @NotNull(message = "Product is required")
        @Positive
        Long productId,

        @NotNull(message = "Movement type is required")
        MovementType type,

        @NotNull(message = "Quantity is required")
        @PositiveOrZero
        Integer quantity,

        String reason

) {}