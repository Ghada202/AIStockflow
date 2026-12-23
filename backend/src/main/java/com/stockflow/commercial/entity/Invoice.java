package com.stockflow.commercial.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;
import com.stockflow.entity.User;
import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "invoices")
@Getter
@Setter
@NoArgsConstructor
public class Invoice {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "invoice_number", nullable = false, length = 60)
    private String invoiceNumber;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "sales_order_id", nullable = false)
    private SalesOrder salesOrder;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "issued_by_id", nullable = false)
    private User issuedBy;

    @Column(name = "issued_at", nullable = false)
    private Instant issuedAt;

    @Column(name = "customer_snapshot", nullable = false, columnDefinition = "text")
    private String customerSnapshot;

    @Column(name = "company_snapshot", nullable = false, columnDefinition = "text")
    private String companySnapshot;

    @Column(name = "currency", nullable = false, length = 3)
    private String currency;

    @Column(name = "total_ht", nullable = false, precision = 19, scale = 3)
    private BigDecimal totalHt;

    @Column(name = "total_tax", nullable = false, precision = 19, scale = 3)
    private BigDecimal totalTax;

    @Column(name = "total_ttc", nullable = false, precision = 19, scale = 3)
    private BigDecimal totalTtc;
}
