package com.stockflow.commercial.mapper;

import com.stockflow.commercial.dto.InvoicePaymentRequest;
import com.stockflow.commercial.dto.InvoicePaymentResponse;
import com.stockflow.commercial.dto.PaymentResponse;
import com.stockflow.commercial.dto.PurchasePaymentRequest;
import com.stockflow.commercial.entity.Invoice;
import com.stockflow.commercial.entity.Payment;
import com.stockflow.commercial.entity.PurchaseOrder;
import com.stockflow.commercial.enums.PaymentMethod;
import com.stockflow.entity.User;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Objects;

@Component
public class PaymentMapper {

    /** Service must check parent state, balance and request key under a lock. */
    public Payment toInvoiceEntity(Invoice invoice, InvoicePaymentRequest request, User actor, Instant now) {
        Payment payment = newPayment(request.amount(), request.method(), request.requestKey(), request.reference(), actor, now);
        payment.setInvoice(Objects.requireNonNull(invoice));
        return payment;
    }

    /** Management only supplier payment. */
    public Payment toPurchaseEntity(PurchaseOrder order, PurchasePaymentRequest request, User actor, Instant now) {
        Payment payment = newPayment(request.amount(), request.method(), request.requestKey(), request.reference(), actor, now);
        payment.setPurchaseOrder(Objects.requireNonNull(order));
        return payment;
    }

    public PaymentResponse toResponse(Payment payment) {
        validateTarget(payment);
        return new PaymentResponse(payment.getId(), payment.getInvoice() == null ? null : payment.getInvoice().getId(),
                payment.getPurchaseOrder() == null ? null : payment.getPurchaseOrder().getId(),
                payment.getRecordedBy().getId(), payment.getAmount(), payment.getMethod(),
                payment.getPaidAt(), payment.getReference());
    }

    /** Rejects supplier payments instead of silently masking them. */
    public InvoicePaymentResponse toInvoiceResponse(Payment payment) {
        validateTarget(payment);
        if (payment.getInvoice() == null) throw new IllegalArgumentException("Not an invoice payment");
        return new InvoicePaymentResponse(payment.getId(), payment.getInvoice().getId(), payment.getRecordedBy().getId(),
                payment.getAmount(), payment.getMethod(), payment.getPaidAt(), payment.getReference());
    }

    public InvoicePaymentResponse toEmployeeResponse(Payment payment) {
        return toInvoiceResponse(payment);
    }

    private static Payment newPayment(BigDecimal amount, PaymentMethod method, String requestKey,
                                      String reference, User actor, Instant now) {
        BigDecimal normalized = MappingSupport.money(amount, "payment amount");
        if (normalized.signum() <= 0) throw new IllegalArgumentException("Payment must be positive");
        if (requestKey == null || requestKey.isBlank()) throw new IllegalArgumentException("requestKey is required");
        Payment payment = new Payment();
        payment.setAmount(normalized);
        payment.setMethod(Objects.requireNonNull(method));
        payment.setRequestKey(requestKey);
        payment.setReference(MappingSupport.optional(reference));
        payment.setRecordedBy(Objects.requireNonNull(actor));
        payment.setPaidAt(Objects.requireNonNull(now));
        return payment;
    }

    private static void validateTarget(Payment payment) {
        if ((payment.getInvoice() == null) == (payment.getPurchaseOrder() == null)) {
            throw new IllegalStateException("Payment requires exactly one document target");
        }
    }
}
