package com.stockflow.commercial.dto;

import jakarta.validation.Valid;
import java.math.BigDecimal;

public record SalesOrderItemManagementResponse(
        @Valid SalesOrderItemResponse item,
        BigDecimal unitCost,
        BigDecimal grossProfit
) {}