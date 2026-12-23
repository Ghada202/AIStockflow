package com.stockflow.commercial.dto;

import java.math.BigDecimal;

public record InvoiceItemResponse(
        Long id,
        String productName,
        String productSku,
        Integer quantity,
        BigDecimal unitPrice,
        BigDecimal discountRate,
        BigDecimal taxRate,
        BigDecimal lineHt,
        BigDecimal lineTax,
        BigDecimal lineTtc
) {}