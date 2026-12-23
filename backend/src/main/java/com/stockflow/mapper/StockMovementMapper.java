package com.stockflow.mapper;

import com.stockflow.dto.movement.StockMovementResponse;

import com.stockflow.entity.StockMovement;
import com.stockflow.entity.StockTransfer;
import com.stockflow.entity.Warehouse;
import com.stockflow.entity.Product;
import com.stockflow.entity.User;

import org.springframework.stereotype.Component;

@Component
public class StockMovementMapper {

    public StockMovementResponse toResponse(
            StockMovement movement
    ) {

        Product product =
                movement.getProduct();

        User user =
                movement.getUser();

        Warehouse warehouse =
                movement.getWarehouse();

        StockTransfer transfer =
                movement.getTransfer();

        return new StockMovementResponse(

                movement.getId(),

                product.getId(),
                product.getName(),
                product.getSku(),

                user.getId(),
                user.getFullName(),

                movement.getType(),

                movement.getQuantity(),
                movement.getPreviousQuantity(),
                movement.getNewQuantity(),

                movement.getReason(),
                movement.getCreatedAt(),

                warehouse != null
                        ? warehouse.getId()
                        : null,

                warehouse != null
                        ? warehouse.getCode()
                        : null,

                warehouse != null
                        ? warehouse.getName()
                        : null,

                transfer != null
                        ? transfer.getId()
                        : null,

                transfer != null
                        ? transfer.getReference()
                        : null
        );
    }
}