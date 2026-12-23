package com.stockflow.commercial.dto;

import com.stockflow.commercial.enums.PaymentStatus;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public record InvoiceResponse(
        Long id,
        String invoiceNumber,
        Long salesOrderId,
        Long issuedById,
        Instant issuedAt,
        String customerSnapshot,
        String companySnapshot,
        String currency,
        BigDecimal totalHt,
        BigDecimal totalTax,
        BigDecimal totalTtc,
        BigDecimal paidAmount,
        BigDecimal remainingAmount,
        PaymentStatus paymentStatus,
        List<InvoiceItemResponse> items
) {}