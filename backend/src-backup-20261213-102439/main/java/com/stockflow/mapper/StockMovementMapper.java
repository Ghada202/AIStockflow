package org.example.stock.mapper;

import org.example.stock.entity.StockMovement;
import org.example.stock.dto.movement.StockMovementResponse;
import org.springframework.stereotype.Component;

@Component
public class StockMovementMapper {
    public StockMovementResponse toResponse(StockMovement m) {
        return new StockMovementResponse(
                m.getId(),
                m.getProduct().getId(),
                m.getProduct().getName(),
                m.getUser().getId(),
                m.getUser().getFullName(),
                m.getType(),
                m.getQuantity(),
                m.getPreviousQuantity(),
                m.getNewQuantity(),
                m.getReason(),
                m.getCreatedAt()
        );
    }
}
