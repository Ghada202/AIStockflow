package org.example.stock.mapper;

import org.example.stock.entity.Notification;
import org.example.stock.dto.notification.NotificationResponse;
import org.springframework.stereotype.Component;

@Component
public class NotificationMapper {
    public NotificationResponse toResponse(Notification n) {
        return new NotificationResponse(
                n.getId(),
                n.getProduct().getId(),
                n.getProduct().getName(),
                n.getType(),
                n.getMessage(),
                n.isResolved(),
                n.getCreatedAt(),
                n.getResolvedAt()
        );
    }
}