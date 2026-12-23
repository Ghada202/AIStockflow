package com.stockflow.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;

@Entity
@Table(
        name = "warehouse_stocks",
        uniqueConstraints = {
                @UniqueConstraint(
                        name = "uq_warehouse_product",
                        columnNames = {
                                "warehouse_id",
                                "product_id"
                        }
                )
        }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class WarehouseStock {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "warehouse_id", nullable = false)
    private Warehouse warehouse;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "product_id", nullable = false)
    private Product product;

    @Builder.Default
    @Column(nullable = false)
    private Integer quantity = 0;

    @Builder.Default
    @Column(name = "min_stock", nullable = false)
    private Integer minStock = 5;

    @Version
    @Column(nullable = false)
    private Long version;

    @Column(
            name = "created_at",
            nullable = false,
            updatable = false
    )
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    protected void onCreate() {
        Instant now = Instant.now();
        createdAt = now;
        updatedAt = now;
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = Instant.now();
    }

    @Transient
    public boolean isOutOfStock() {
        return quantity == 0;
    }

    @Transient
    public boolean isLowStock() {
        return quantity > 0 && quantity <= minStock;
    }

    @Transient
    public String getStockStatus() {

        if (isOutOfStock()) {
            return "OUT_OF_STOCK";
        }

        if (isLowStock()) {
            return "LOW_STOCK";
        }

        return "IN_STOCK";
    }
}