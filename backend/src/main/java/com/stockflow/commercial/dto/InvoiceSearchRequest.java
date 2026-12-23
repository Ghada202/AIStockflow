package com.stockflow.commercial.dto;

import jakarta.validation.constraints.*;

public record InvoiceSearchRequest(

        @Size(max = 100)
        String keyword,

        @Positive
        Long warehouseId,

        @Positive
        Long customerId

) {}