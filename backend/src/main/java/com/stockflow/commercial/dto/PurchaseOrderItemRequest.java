package com.stockflow.commercial.dto;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;

public record PurchaseOrderItemRequest(

        @NotNull
        @Positive
        Long productId,

        @NotNull
        @Positive
        Integer quantity,

        @NotNull
        @DecimalMin("0.000")
        @Digits(integer = 16, fraction = 3)
        BigDecimal unitPrice,

        @NotNull
        @DecimalMin("0")
        @DecimalMax("100")
        @Digits(integer = 3, fraction = 4)
        BigDecimal discountRate,

        @NotNull
        @DecimalMin("0")
        @DecimalMax("100")
        @Digits(integer = 3, fraction = 4)
        BigDecimal taxRate

) {}