package com.stockflow.commercial.dto;

import java.math.BigDecimal;

public record LineAmounts(
        BigDecimal lineHt,
        BigDecimal lineTax,
        BigDecimal lineTtc
) {}