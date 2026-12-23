package com.stockflow.commercial.dto;

import jakarta.validation.constraints.*;

public record PurchaseReceiptItemRequest(

        @NotNull
        @Positive
        Long purchaseOrderItemId,

        @NotNull
        @Positive
        Integer quantity

) {}