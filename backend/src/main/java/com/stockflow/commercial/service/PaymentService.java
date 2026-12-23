package com.stockflow.commercial.service;

import com.stockflow.commercial.dto.*;
import com.stockflow.commercial.entity.*;
import com.stockflow.commercial.enums.*;
import com.stockflow.commercial.mapper.PaymentMapper;
import com.stockflow.commercial.repository.PaymentRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.validation.annotation.Validated;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Objects;

@Service
@RequiredArgsConstructor
@Validated
@Transactional(readOnly = true, isolation = org.springframework.transaction.annotation.Isolation.REPEATABLE_READ)
public class PaymentService {
    private final PaymentRepository repository;
    private final PaymentMapper mapper;
    private final CommercialData data;
    private final CommercialAccess access;
    private final JdbcTemplate jdbc;

    @Transactional
    public InvoicePaymentResponse payInvoice(@NotNull @Positive Long invoiceId, @Valid @NotNull InvoicePaymentRequest request) {
        var actor = access.actor();
        Invoice invoice = data.lock(Invoice.class, invoiceId);
        lockKey(request.requestKey());
        var existing = data.paymentForKey(request.requestKey());
        if (existing.isPresent()) {
            Payment payment = existing.get();
            CommercialRules.require(payment.getInvoice() != null && invoiceId.equals(payment.getInvoice().getId()), "Request key already used for another document");
            checkRetry(payment, request.amount(), request.method(), request.reference());
            return mapper.toInvoiceResponse(payment);
        }
        CommercialRules.checkBalance(invoice.getTotalTtc(), data.invoicePaid(invoiceId), request.amount());
        Payment payment = mapper.toInvoiceEntity(invoice, request, actor, Instant.now());
        return mapper.toInvoiceResponse(repository.saveAndFlush(payment));
    }

    @Transactional
    public PaymentResponse payPurchase(@NotNull @Positive Long purchaseId, @Valid @NotNull PurchasePaymentRequest request) {
        var actor = access.management();
        PurchaseOrder order = data.lock(PurchaseOrder.class, purchaseId);
        lockKey(request.requestKey());
        var existing = data.paymentForKey(request.requestKey());
        if (existing.isPresent()) {
            Payment payment = existing.get();
            CommercialRules.require(payment.getPurchaseOrder() != null && purchaseId.equals(payment.getPurchaseOrder().getId()), "Request key already used for another document");
            checkRetry(payment, request.amount(), request.method(), request.reference());
            return mapper.toResponse(payment);
        }
        CommercialRules.require(order.getStatus() == PurchaseStatus.CONFIRMED || order.getStatus() == PurchaseStatus.PARTIALLY_RECEIVED
                || order.getStatus() == PurchaseStatus.RECEIVED, "Purchase must be confirmed before payment");
        CommercialRules.checkBalance(order.getTotalTtc(), data.purchasePaid(purchaseId), request.amount());
        Payment payment = mapper.toPurchaseEntity(order, request, actor, Instant.now());
        return mapper.toResponse(repository.saveAndFlush(payment));
    }

    public List<InvoicePaymentResponse> getInvoicePayments(@NotNull @Positive Long invoiceId) {
        access.actor();
        data.find(Invoice.class, invoiceId);
        return data.invoicePayments(invoiceId).stream().map(mapper::toInvoiceResponse).toList();
    }

    public List<PaymentResponse> getPurchasePayments(@NotNull @Positive Long purchaseId) {
        access.management();
        data.find(PurchaseOrder.class, purchaseId);
        return data.purchasePayments(purchaseId).stream().map(mapper::toResponse).toList();
    }

    public PaymentResponse getById(@NotNull @Positive Long id) {
        access.management();
        return mapper.toResponse(data.find(Payment.class, id));
    }

    public InvoicePaymentResponse getInvoicePayment(@NotNull @Positive Long id) {
        access.actor();
        Payment payment = data.find(Payment.class, id);
        if (payment.getInvoice() == null) throw new org.springframework.security.access.AccessDeniedException("Supplier payment is restricted");
        return mapper.toEmployeeResponse(payment);
    }

    /** Global idempotency key: even different parent documents cannot concurrently consume the same key. */
    private void lockKey(String key) {
        jdbc.queryForObject("select 1 from pg_advisory_xact_lock(hashtextextended(cast(? as text), 731617002))",
                Integer.class, CommercialRules.key(key));
    }

    private void checkRetry(Payment payment, BigDecimal amount, PaymentMethod method, String reference) {
        CommercialRules.require(payment.getAmount().compareTo(CommercialRules.money(amount)) == 0
                        && payment.getMethod() == method
                        && Objects.equals(payment.getReference(), CommercialRules.optional(reference)),
                "Payment request key has a different payload");
    }
}
