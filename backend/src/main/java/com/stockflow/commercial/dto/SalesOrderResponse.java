package com.stockflow.commercial.dto;

import com.stockflow.commercial.enums.SalesStatus;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public record SalesOrderResponse(
        Long id,
        String reference,
        Long warehouseId,
        Long createdById,
        Long customerId,
        SalesStatus status,
        BigDecimal totalHt,
        BigDecimal totalTax,
        BigDecimal totalTtc,
        Instant createdAt,
        Instant confirmedAt,
        Instant cancelledAt,
        Long version,
        Long invoiceId,
        List<SalesOrderItemResponse> items
) {}