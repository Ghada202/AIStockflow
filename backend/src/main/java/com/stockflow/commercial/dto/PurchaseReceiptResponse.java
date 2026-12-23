package com.stockflow.commercial.dto;

import java.time.Instant;
import java.util.List;

public record PurchaseReceiptResponse(
        Long id,
        String reference,
        Long purchaseOrderId,
        Long warehouseId,
        Long receivedById,
        Instant receivedAt,
        List<PurchaseReceiptItemResponse> items
) {}