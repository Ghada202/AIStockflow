package com.stockflow.mapper;

import com.stockflow.dto.warehouse.WarehouseStockRequest;
import com.stockflow.dto.warehouse.WarehouseStockResponse;

import com.stockflow.entity.Warehouse;
import com.stockflow.entity.WarehouseStock;
import com.stockflow.entity.Product;

import org.springframework.stereotype.Component;

import java.math.BigDecimal;

@Component
public class WarehouseStockMapper {

    public WarehouseStock toEntity(
            WarehouseStockRequest request,
            Warehouse warehouse,
            Product product
    ) {

        return WarehouseStock.builder()
                .warehouse(warehouse)
                .product(product)
                .quantity(0)
                .minStock(request.minStock())
                .build();
    }

    public void updateEntity(
            WarehouseStock warehouseStock,
            WarehouseStockRequest request
    ) {

        warehouseStock.setMinStock(
                request.minStock()
        );
    }

    public WarehouseStockResponse toResponse(
            WarehouseStock warehouseStock
    ) {

        Warehouse warehouse =
                warehouseStock.getWarehouse();

        Product product =
                warehouseStock.getProduct();

        BigDecimal stockValue = calculateStockValue(
                product.getPurchasePrice(),
                warehouseStock.getQuantity()
        );

        String categoryName =
                product.getCategory() != null
                        ? product.getCategory().getName()
                        : null;

        return new WarehouseStockResponse(
                warehouseStock.getId(),

                warehouse.getId(),
                warehouse.getCode(),
                warehouse.getName(),

                product.getId(),
                product.getSku(),
                product.getName(),
                product.getBarcode(),

                categoryName,

                warehouseStock.getQuantity(),
                warehouseStock.getMinStock(),

                product.getPurchasePrice(),
                product.getSellingPrice(),

                stockValue,

                warehouseStock.getStockStatus(),

                warehouseStock.getVersion(),

                warehouseStock.getCreatedAt(),
                warehouseStock.getUpdatedAt()
        );
    }

    private BigDecimal calculateStockValue(
            BigDecimal purchasePrice,
            Integer quantity
    ) {

        return purchasePrice.multiply(
                BigDecimal.valueOf(quantity)
        );
    }
}