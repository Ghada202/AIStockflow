package com.stockflow.entity;

import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "products")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Product {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 100)
    private String sku;

    @Column(nullable = false, length = 150)
    private String name;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Builder.Default
    @Column(name = "purchase_price", nullable = false,
            precision = 15, scale = 3)
    private BigDecimal purchasePrice = BigDecimal.ZERO;

    @Builder.Default
    @Column(name = "selling_price", nullable = false,
            precision = 15, scale = 3)
    private BigDecimal sellingPrice = BigDecimal.ZERO;

    @Builder.Default
    @Column(nullable = false)
    private int quantity = 0;

    @Builder.Default
    @Column(name = "min_stock", nullable = false)
    private int minStock = 5;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "category_id", nullable = false)
    private Category category;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "supplier_id")
    private Supplier supplier;

    @Column(unique = true, length = 100)
    private String barcode;

    @Column(name = "image_url", columnDefinition = "TEXT")
    private String imageUrl;

    @Builder.Default
    @Column(nullable = false)
    private boolean active = true;

    @Version
    @Column(nullable = false)
    private Long version;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    protected void onCreate() {
        createdAt = Instant.now();
        updatedAt = createdAt;
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = Instant.now();
    }

    @Transient
    public BigDecimal getStockValue() {
        return purchasePrice.multiply(
                BigDecimal.valueOf(quantity)
        );
    }

    @Transient
    public boolean isLowStock() {
        return active && quantity > 0 && quantity <= minStock;
    }

    @Transient
    public boolean isOutOfStock() {
        return active && quantity == 0;
    }
}
