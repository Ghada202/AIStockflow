package org.example.stock.dto.movement;

import org.example.stock.enums.MovementType;
import java.time.Instant;

public record StockMovementResponse(

        Long id,

        Long productId,
        String productName,
        String productSku,

        Long userId,
        String userFullName,

        MovementType type,

        Integer quantity,
        Integer previousQuantity,
        Integer newQuantity,

        String reason,

        Instant createdAt

) {}