package com.stockflow.commercial.repository;

import com.stockflow.commercial.entity.InvoiceItem;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.util.List;

@Repository
public interface InvoiceItemRepository
        extends JpaRepository<InvoiceItem, Long> {

    List<InvoiceItem> findByInvoice_IdOrderByIdAsc(
            Long invoiceId
    );

    long countByInvoice_Id(Long invoiceId);

    @Query("""
        SELECT COALESCE(SUM(i.lineHt), 0)
        FROM InvoiceItem i
        WHERE i.invoice.id = :invoiceId
        """)
    BigDecimal sumTotalHt(
            @Param("invoiceId") Long invoiceId
    );

    @Query("""
        SELECT COALESCE(SUM(i.lineTax), 0)
        FROM InvoiceItem i
        WHERE i.invoice.id = :invoiceId
        """)
    BigDecimal sumTotalTax(
            @Param("invoiceId") Long invoiceId
    );

    @Query("""
        SELECT COALESCE(SUM(i.lineTtc), 0)
        FROM InvoiceItem i
        WHERE i.invoice.id = :invoiceId
        """)
    BigDecimal sumTotalTtc(
            @Param("invoiceId") Long invoiceId
    );
}