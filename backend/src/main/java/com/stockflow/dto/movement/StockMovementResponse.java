package com.stockflow.dto.movement;
import com.stockflow.enums.MovementType;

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

        Instant createdAt,

        Long warehouseId,

        String warehouseCode,

        String warehouseName,

        Long transferId,

        String transferReference

) {

    // Compatibility with existing Java code and tests
    public StockMovementResponse(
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
    ) {

        this(
                id,
                productId,
                productName,
                productSku,
                userId,
                userFullName,
                type,
                quantity,
                previousQuantity,
                newQuantity,
                reason,
                createdAt,
                null,
                null,
                null,
                null,
                null
        );
    }
}