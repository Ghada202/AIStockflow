package com.stockflow.entity;

import com.stockflow.enums.TransferStatus;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "stock_transfers")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class StockTransfer {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(
            nullable = false,
            unique = true,
            length = 100
    )
    private String reference;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(
            name = "source_warehouse_id",
            nullable = false
    )
    private Warehouse sourceWarehouse;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(
            name = "destination_warehouse_id",
            nullable = false
    )
    private Warehouse destinationWarehouse;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "completed_by")
    private User completedBy;

    @Builder.Default
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private TransferStatus status = TransferStatus.PENDING;

    @Column(columnDefinition = "TEXT")
    private String reason;

    @Builder.Default
    @OneToMany(
            mappedBy = "transfer",
            cascade = CascadeType.PERSIST
    )
    private List<StockTransferItem> items = new ArrayList<>();

    @Column(
            name = "created_at",
            nullable = false,
            updatable = false
    )
    private Instant createdAt;

    @Column(name = "completed_at")
    private Instant completedAt;

    @Column(name = "cancelled_at")
    private Instant cancelledAt;

    @PrePersist
    protected void onCreate() {
        createdAt = Instant.now();
    }

    public void addItem(StockTransferItem item) {
        items.add(item);
        item.setTransfer(this);
    }

    @Transient
    public boolean isPending() {
        return status == TransferStatus.PENDING;
    }

    @Transient
    public boolean isCompleted() {
        return status == TransferStatus.COMPLETED;
    }

    @Transient
    public boolean isCancelled() {
        return status == TransferStatus.CANCELLED;
    }

    @Transient
    public long getTotalQuantity() {

        return items.stream()
                .mapToLong(StockTransferItem::getQuantity)
                .sum();
    }
}