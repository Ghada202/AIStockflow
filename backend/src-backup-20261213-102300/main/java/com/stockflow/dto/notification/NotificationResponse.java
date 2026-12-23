package org.example.stock.dto.notification;

import org.example.stock.enums.NotificationType;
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
        Instant resolvedAt

) {}