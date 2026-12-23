package com.stockflow.commercial.dto;

import com.stockflow.commercial.enums.PurchaseStatus;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public record PurchaseOrderResponse(
        Long id,
        String reference,
        Long warehouseId,
        Long createdById,
        Long supplierId,
        PurchaseStatus status,
        BigDecimal totalHt,
        BigDecimal totalTax,
        BigDecimal totalTtc,
        Instant createdAt,
        Instant confirmedAt,
        Instant cancelledAt,
        Long version,
        List<PurchaseOrderItemResponse> items
) {}