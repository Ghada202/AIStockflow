package com.stockflow.commercial.repository;

import com.stockflow.commercial.entity.Invoice;

import jakarta.persistence.LockModeType;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Optional;

@Repository
public interface InvoiceRepository
        extends JpaRepository<Invoice, Long> {

    Optional<Invoice> findByInvoiceNumber(
            String invoiceNumber
    );

    Optional<Invoice> findBySalesOrder_Id(
            Long salesOrderId
    );

    boolean existsByInvoiceNumber(
            String invoiceNumber
    );

    boolean existsBySalesOrder_Id(
            Long salesOrderId
    );

    Page<Invoice> findBySalesOrder_Customer_Id(
            Long customerId,
            Pageable pageable
    );

    Page<Invoice> findBySalesOrder_Warehouse_Id(
            Long warehouseId,
            Pageable pageable
    );

    Page<Invoice> findByIssuedBy_Id(
            Long userId,
            Pageable pageable
    );

    Page<Invoice> findByIssuedAtGreaterThanEqualAndIssuedAtLessThan(
            Instant start,
            Instant end,
            Pageable pageable
    );

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
        SELECT i FROM Invoice i
        WHERE i.id = :id
        """)
    Optional<Invoice> findByIdForUpdate(
            @Param("id") Long id
    );

    @Query("""
        SELECT i FROM Invoice i
        WHERE (:customerId IS NULL
            OR i.salesOrder.customer.id = :customerId)
        AND (:warehouseId IS NULL
            OR i.salesOrder.warehouse.id = :warehouseId)
        AND LOWER(i.invoiceNumber)
            LIKE LOWER(CONCAT('%', :keyword, '%'))
        """)
    Page<Invoice> search(
            @Param("keyword") String keyword,
            @Param("customerId") Long customerId,
            @Param("warehouseId") Long warehouseId,
            Pageable pageable
    );

    @Query("""
        SELECT COALESCE(SUM(i.totalTtc), 0)
        FROM Invoice i
        WHERE i.issuedAt >= :start
        AND i.issuedAt < :end
        """)
    BigDecimal sumInvoicedAmount(
            @Param("start") Instant start,
            @Param("end") Instant end
    );

    long countBySalesOrder_Warehouse_Id(
            Long warehouseId
    );

    long countBySalesOrder_Customer_Id(
            Long customerId
    );
}