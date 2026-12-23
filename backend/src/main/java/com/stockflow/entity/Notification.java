package com.stockflow.entity;
import com.stockflow.enums.NotificationScope;
import com.stockflow.enums.NotificationType;

import jakarta.persistence.*;

import lombok.*;

import java.time.Instant;

@Entity
@Table(name = "notifications")
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Notification {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;


    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "product_id")
    private Product product;


    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "warehouse_id")
    private Warehouse warehouse;


    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "transfer_id")
    private StockTransfer transfer;


    @Enumerated(EnumType.STRING)
    @Column(
            name = "scope",
            nullable = false,
            length = 20
    )
    @Builder.Default
    private NotificationScope scope =
            NotificationScope.GLOBAL;


    @Enumerated(EnumType.STRING)
    @Column(
            name = "type",
            nullable = false,
            length = 50
    )
    private NotificationType type;


    @Column(
            name = "message",
            nullable = false,
            columnDefinition = "TEXT"
    )
    private String message;


    @Column(
            name = "resolved",
            nullable = false
    )
    @Builder.Default
    private boolean resolved = false;


    @Column(
            name = "created_at",
            nullable = false,
            updatable = false
    )
    private Instant createdAt;


    @Column(name = "resolved_at")
    private Instant resolvedAt;


    @PrePersist
    protected void onCreate() {

        if (createdAt == null) {

            createdAt = Instant.now();
        }

        if (scope == null) {

            scope = NotificationScope.GLOBAL;
        }
    }


    public void resolve() {

        if (!resolved) {

            resolved = true;

            resolvedAt = Instant.now();
        }
    }


    @Transient
    public boolean isGlobalNotification() {

        return scope == NotificationScope.GLOBAL;
    }


    @Transient
    public boolean isWarehouseNotification() {

        return scope == NotificationScope.WAREHOUSE;
    }


    @Transient
    public boolean isTransferNotification() {

        return scope == NotificationScope.TRANSFER;
    }
}