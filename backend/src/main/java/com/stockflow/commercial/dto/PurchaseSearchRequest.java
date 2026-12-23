package com.stockflow.commercial.dto;

import com.stockflow.commercial.enums.PurchaseStatus;
import jakarta.validation.constraints.*;

public record PurchaseSearchRequest(

        @Size(max = 100)
        String keyword,

        PurchaseStatus status,

        @Positive
        Long warehouseId,

        @Positive
        Long supplierId

) {}