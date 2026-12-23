package org.example.stock.dto.product;

import java.math.BigDecimal;
import java.time.Instant;

public record ProductResponse(

        Long id,
        String sku,
        String name,
        String description,

        BigDecimal purchasePrice,
        BigDecimal sellingPrice,

        Integer quantity,
        Integer minStock,

        Long categoryId,
        String categoryName,

        Long supplierId,
        String supplierName,

        String barcode,
        String imageUrl,

        BigDecimal stockValue,
        String stockStatus,

        boolean active,

        Instant createdAt,
        Instant updatedAt

) {}