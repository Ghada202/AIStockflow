package com.stockflow.commercial.dto;

public record PurchaseReceiptItemResponse(
        Long id,
        Long purchaseOrderItemId,
        Long productId,
        String productName,
        String productSku,
        Integer quantity
) {}