package com.stockflow.dto.notification;

import com.stockflow.enums.NotificationScope;
import com.stockflow.enums.NotificationType;

import java.time.Instant;

public record NotificationResponse(

        Long id,

        Long productId,

        String productName,

        String productSku,

        NotificationType type,

        String message,

        boolean resolved,

        Instant createdAt,

        Instant resolvedAt,

        NotificationScope scope,

        Long warehouseId,

        String warehouseCode,

        String warehouseName,

        Long transferId,

        String transferReference

) {

    // Compatibility with old StockFlow API

    public NotificationResponse(

            Long id,

            Long productId,

            String productName,

            String productSku,

            NotificationType type,

            String message,

            boolean resolved,

            Instant createdAt,

            Instant resolvedAt

    ) {

        this(
                id,
                productId,
                productName,
                productSku,
                type,
                message,
                resolved,
                createdAt,
                resolvedAt,
                NotificationScope.GLOBAL,
                null,
                null,
                null,
                null,
                null
        );
    }
}
