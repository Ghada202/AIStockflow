package com.stockflow.commercial.dto;

import java.math.BigDecimal;

public record PurchaseOrderItemResponse(
        Long id,
        Long productId,
        String productName,
        String productSku,
        Integer quantity,
        BigDecimal unitPrice,
        BigDecimal discountRate,
        BigDecimal taxRate,
        BigDecimal lineHt,
        BigDecimal lineTax,
        BigDecimal lineTtc,
        Long receivedQuantity,
        Long remainingQuantity
) {}