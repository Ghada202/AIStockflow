package com.stockflow.repository;
import com.stockflow.entity.Notification;

import com.stockflow.enums.NotificationScope;
import com.stockflow.enums.NotificationType;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.jpa.repository.EntityGraph;

import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface NotificationRepository
        extends JpaRepository<Notification, Long> {


    // ==========================================
    // NOTIFICATION HISTORY
    // ==========================================

    @EntityGraph(attributePaths = {
            "product",
            "warehouse",
            "transfer"
    })
    List<Notification> findAllByOrderByCreatedAtDescIdDesc();


    @EntityGraph(attributePaths = {
            "product",
            "warehouse",
            "transfer"
    })
    List<Notification>
    findByResolvedFalseOrderByCreatedAtDescIdDesc();


    @EntityGraph(attributePaths = {
            "product",
            "warehouse",
            "transfer"
    })
    List<Notification>
    findByProductIdOrderByCreatedAtDescIdDesc(
            Long productId
    );


    @EntityGraph(attributePaths = {
            "product",
            "warehouse",
            "transfer"
    })
    Page<Notification> findByWarehouseId(
            Long warehouseId,
            Pageable pageable
    );


    @EntityGraph(attributePaths = {
            "product",
            "warehouse",
            "transfer"
    })
    Page<Notification> findByTransferId(
            Long transferId,
            Pageable pageable
    );


    @EntityGraph(attributePaths = {
            "product",
            "warehouse",
            "transfer"
    })
    Page<Notification> findByScope(
            NotificationScope scope,
            Pageable pageable
    );


    @EntityGraph(attributePaths = {
            "product",
            "warehouse",
            "transfer"
    })
    Page<Notification> findByType(
            NotificationType type,
            Pageable pageable
    );


    @EntityGraph(attributePaths = {
            "product",
            "warehouse",
            "transfer"
    })
    Page<Notification> findByResolvedFalse(
            Pageable pageable
    );


    // ==========================================
    // GLOBAL STOCK ALERT
    // ==========================================

    Optional<Notification>
    findByProductIdAndScopeAndResolvedFalse(
            Long productId,
            NotificationScope scope
    );


    // ==========================================
    // LOCAL STOCK ALERT
    // ==========================================

    Optional<Notification>
    findByProductIdAndWarehouseIdAndScopeAndResolvedFalse(
            Long productId,
            Long warehouseId,
            NotificationScope scope
    );


    // ==========================================
    // TRANSFER NOTIFICATIONS
    // ==========================================

    Optional<Notification>
    findByTransferIdAndType(
            Long transferId,
            NotificationType type
    );


    // ==========================================
    // RESOLVE PRODUCT ALERTS
    // ==========================================

    List<Notification>
    findByProductIdAndResolvedFalse(
            Long productId
    );


    List<Notification>
    findByWarehouseIdAndResolvedFalse(
            Long warehouseId
    );


    // ==========================================
    // COUNTERS
    // ==========================================

    long countByResolvedFalse();

    long countByResolvedTrue();

    long countByTypeAndResolvedFalse(
            NotificationType type
    );

    long countByScopeAndResolvedFalse(
            NotificationScope scope
    );


    // ==========================================
    // ADVANCED SEARCH
    // ==========================================

    @EntityGraph(attributePaths = {
            "product",
            "warehouse",
            "transfer"
    })
    @Query("""
        SELECT n
        FROM Notification n
        WHERE (
            :scope IS NULL
            OR n.scope = :scope
        )
        AND (
            :type IS NULL
            OR n.type = :type
        )
        AND (
            :resolved IS NULL
            OR n.resolved = :resolved
        )
        """)
    Page<Notification> searchNotifications(

            @Param("scope")
            NotificationScope scope,

            @Param("type")
            NotificationType type,

            @Param("resolved")
            Boolean resolved,

            Pageable pageable
    );
    // ==========================================
// LEGACY API COMPATIBILITY - V1 TO V4
// ==========================================

    @Query("""
    SELECT n
    FROM Notification n
    WHERE n.product.id = :productId
    AND n.resolved = false
    AND n.scope = com.stockflow.enums.NotificationScope.GLOBAL
    """)
    Optional<Notification> findByProduct_IdAndResolvedFalse(
            @Param("productId") Long productId
    );
}