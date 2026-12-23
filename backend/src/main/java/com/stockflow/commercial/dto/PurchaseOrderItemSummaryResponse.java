package com.stockflow.commercial.dto;

public record PurchaseOrderItemSummaryResponse(
        Long id,
        Long productId,
        String productName,
        String productSku,
        Integer quantity,
        Long receivedQuantity,
        Long remainingQuantity
) {}