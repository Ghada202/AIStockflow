package org.example.stock.dto.product;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;

public record ProductRequest(

        @NotBlank(message = "SKU is required")
        @Size(max = 100)
        String sku,

        @NotBlank(message = "Product name is required")
        @Size(max = 150)
        String name,

        String description,

        @NotNull(message = "Purchase price is required")
        @PositiveOrZero
        @Digits(integer = 12, fraction = 3)
        BigDecimal purchasePrice,

        @NotNull(message = "Selling price is required")
        @PositiveOrZero
        @Digits(integer = 12, fraction = 3)
        BigDecimal sellingPrice,

        @NotNull(message = "Minimum stock is required")
        @PositiveOrZero
        Integer minStock,

        @NotNull(message = "Category is required")
        @Positive
        Long categoryId,

        @Positive
        Long supplierId,

        @Size(max = 100)
        String barcode,

        String imageUrl

) {}