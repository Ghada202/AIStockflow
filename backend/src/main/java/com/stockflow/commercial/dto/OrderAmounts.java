package com.stockflow.commercial.dto;

import java.math.BigDecimal;

public record OrderAmounts(
        BigDecimal totalHt,
        BigDecimal totalTax,
        BigDecimal totalTtc
) {}