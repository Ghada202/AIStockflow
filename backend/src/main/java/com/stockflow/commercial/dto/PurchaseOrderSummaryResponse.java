package com.stockflow.commercial.dto;

import com.stockflow.commercial.enums.PurchaseStatus;

import java.time.Instant;
import java.util.List;

public record PurchaseOrderSummaryResponse(
        Long id,
        String reference,
        Long warehouseId,
        Long createdById,
        Long supplierId,
        PurchaseStatus status,
        Instant createdAt,
        Instant confirmedAt,
        Instant cancelledAt,
        Long version,
        List<PurchaseOrderItemSummaryResponse> items
) {}