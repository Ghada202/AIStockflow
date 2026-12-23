package com.stockflow.commercial.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.List;

public record SalesOrderRequest(

        @NotNull
        @Positive
        Long customerId,

        @NotNull
        @Positive
        Long warehouseId,

        @NotEmpty
        @Size(max = 200)
        List<@NotNull @Valid SalesOrderItemRequest> items

) {}