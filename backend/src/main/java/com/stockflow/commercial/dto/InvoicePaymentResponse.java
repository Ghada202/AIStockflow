package com.stockflow.commercial.dto;

import com.stockflow.commercial.enums.PaymentMethod;

import java.math.BigDecimal;
import java.time.Instant;

public record InvoicePaymentResponse(
        Long id,
        Long invoiceId,
        Long recordedById,
        BigDecimal amount,
        PaymentMethod method,
        Instant paidAt,
        String reference
) {}