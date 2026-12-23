package com.stockflow.commercial.dto;

import java.math.BigDecimal;
import java.util.List;

public record SalesOrderManagementResponse(
        SalesOrderResponse sale,
        List<SalesOrderItemManagementResponse> financialItems,
        BigDecimal grossProfit
) {}