package com.stockflow.commercial.dto;

import jakarta.validation.constraints.*;

public record SalesOrderItemRequest(

        @NotNull
        @Positive
        Long productId,

        @NotNull
        @Positive
        Integer quantity

) {}