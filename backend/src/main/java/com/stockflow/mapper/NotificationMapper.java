package com.stockflow.mapper;

import com.stockflow.dto.notification.NotificationResponse;

import com.stockflow.entity.Notification;
import com.stockflow.entity.Product;
import com.stockflow.entity.Warehouse;
import com.stockflow.entity.StockTransfer;

import org.springframework.stereotype.Component;

@Component
public class NotificationMapper {

    public NotificationResponse toResponse(
            Notification notification
    ) {

        Product product =
                notification.getProduct();

        Warehouse warehouse =
                notification.getWarehouse();

        StockTransfer transfer =
                notification.getTransfer();

        return new NotificationResponse(

                notification.getId(),

                product != null
                        ? product.getId()
                        : null,

                product != null
                        ? product.getName()
                        : null,

                product != null
                        ? product.getSku()
                        : null,

                notification.getType(),

                notification.getMessage(),

                notification.isResolved(),

                notification.getCreatedAt(),

                notification.getResolvedAt(),

                notification.getScope(),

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