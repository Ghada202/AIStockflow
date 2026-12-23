package com.stockflow.commercial.repository;

import com.stockflow.commercial.entity.Payment;
import com.stockflow.commercial.enums.PaymentMethod;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Optional;

@Repository
public interface PaymentRepository
        extends JpaRepository<Payment, Long> {

    Optional<Payment> findByRequestKey(
            String requestKey
    );

    boolean existsByRequestKey(String requestKey);

    List<Payment> findByInvoice_IdOrderByPaidAtDescIdDesc(
            Long invoiceId
    );

    List<Payment> findByPurchaseOrder_IdOrderByPaidAtDescIdDesc(
            Long purchaseOrderId
    );

    Page<Payment> findByInvoice_Id(
            Long invoiceId,
            Pageable pageable
    );

    Page<Payment> findByPurchaseOrder_Id(
            Long purchaseOrderId,
            Pageable pageable
    );

    Page<Payment> findByMethod(
            PaymentMethod method,
            Pageable pageable
    );

    Page<Payment> findByRecordedBy_Id(
            Long userId,
            Pageable pageable
    );

    Page<Payment> findByPaidAtGreaterThanEqualAndPaidAtLessThan(
            Instant start,
            Instant end,
            Pageable pageable
    );

    Page<Payment> findByInvoiceIsNotNull(
            Pageable pageable
    );

    Page<Payment> findByPurchaseOrderIsNotNull(
            Pageable pageable
    );

    @Query("""
        SELECT COALESCE(SUM(p.amount), 0)
        FROM Payment p
        WHERE p.invoice.id = :invoiceId
        """)
    BigDecimal sumPaidByInvoiceId(
            @Param("invoiceId") Long invoiceId
    );

    @Query("""
        SELECT COALESCE(SUM(p.amount), 0)
        FROM Payment p
        WHERE p.purchaseOrder.id = :purchaseOrderId
        """)
    BigDecimal sumPaidByPurchaseOrderId(
            @Param("purchaseOrderId") Long purchaseOrderId
    );

    @Query("""
        SELECT COALESCE(SUM(p.amount), 0)
        FROM Payment p
        WHERE p.invoice IS NOT NULL
        AND p.paidAt >= :start
        AND p.paidAt < :end
        """)
    BigDecimal sumCustomerPayments(
            @Param("start") Instant start,
            @Param("end") Instant end
    );

    @Query("""
        SELECT COALESCE(SUM(p.amount), 0)
        FROM Payment p
        WHERE p.purchaseOrder IS NOT NULL
        AND p.paidAt >= :start
        AND p.paidAt < :end
        """)
    BigDecimal sumSupplierPayments(
            @Param("start") Instant start,
            @Param("end") Instant end
    );

    @Query("""
        SELECT COALESCE(SUM(p.amount), 0)
        FROM Payment p
        WHERE p.method = :method
        AND p.invoice IS NOT NULL
        AND p.paidAt >= :start
        AND p.paidAt < :end
        """)
    BigDecimal sumCustomerPaymentsByMethod(
            @Param("method") PaymentMethod method,
            @Param("start") Instant start,
            @Param("end") Instant end
    );

    long countByInvoice_Id(Long invoiceId);

    long countByPurchaseOrder_Id(Long purchaseOrderId);
}