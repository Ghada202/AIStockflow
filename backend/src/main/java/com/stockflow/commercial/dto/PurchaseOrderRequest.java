package com.stockflow.commercial.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.List;

public record PurchaseOrderRequest(

        @NotNull
        @Positive
        Long supplierId,

        @NotNull
        @Positive
        Long warehouseId,

        @NotEmpty
        @Size(max = 200)
        List<@NotNull @Valid PurchaseOrderItemRequest> items

) {}