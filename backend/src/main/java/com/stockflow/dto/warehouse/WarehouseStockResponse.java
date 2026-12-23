package com.stockflow.dto.warehouse;

import java.math.BigDecimal;
import java.time.Instant;

public record WarehouseStockResponse(

        Long id,

        Long warehouseId,

        String warehouseCode,

        String warehouseName,

        Long productId,

        String productSku,

        String productName,

        String barcode,

        String categoryName,

        Integer quantity,

        Integer minStock,

        BigDecimal purchasePrice,

        BigDecimal sellingPrice,

        BigDecimal stockValue,

        String stockStatus,

        Long version,

        Instant createdAt,

        Instant updatedAt

) {
}