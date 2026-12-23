package com.stockflow.commercial.dto;

import com.stockflow.commercial.enums.SalesStatus;
import jakarta.validation.constraints.*;

public record SalesSearchRequest(

        @Size(max = 100)
        String keyword,

        SalesStatus status,

        @Positive
        Long warehouseId,

        @Positive
        Long customerId

) {}