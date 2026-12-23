package com.stockflow.commercial.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;
import com.stockflow.commercial.enums.PurchaseStatus;
import com.stockflow.entity.Supplier;
import com.stockflow.entity.User;
import com.stockflow.entity.Warehouse;
import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "purchase_orders")
@Getter
@Setter
@NoArgsConstructor
public class PurchaseOrder {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "reference", nullable = false, length = 60)
    private String reference;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "supplier_id", nullable = false)
    private Supplier supplier;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "warehouse_id", nullable = false)
    private Warehouse warehouse;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "created_by_id", nullable = false)
    private User createdBy;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 40)
    private PurchaseStatus status;

    @Column(name = "total_ht", nullable = false, precision = 19, scale = 3)
    private BigDecimal totalHt;

    @Column(name = "total_tax", nullable = false, precision = 19, scale = 3)
    private BigDecimal totalTax;

    @Column(name = "total_ttc", nullable = false, precision = 19, scale = 3)
    private BigDecimal totalTtc;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "confirmed_at", nullable = true)
    private Instant confirmedAt;

    @Column(name = "cancelled_at", nullable = true)
    private Instant cancelledAt;

    @Version
    @Column(name = "version", nullable = false)
    private Long version;
}
