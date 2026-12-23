package com.stockflow.repository;

import com.stockflow.entity.StockTransferItem;
import com.stockflow.enums.TransferStatus;

import jakarta.persistence.LockModeType;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

@Repository
public interface StockTransferItemRepository
        extends JpaRepository<StockTransferItem, Long> {

    List<StockTransferItem> findByTransferId(Long transferId);

    Page<StockTransferItem> findByProductId(
            Long productId,
            Pageable pageable
    );

    Optional<StockTransferItem> findByTransferIdAndProductId(
            Long transferId,
            Long productId
    );

    boolean existsByTransferIdAndProductId(
            Long transferId,
            Long productId
    );

    long countByTransferId(Long transferId);

    // =========================
    // TRANSFER ITEMS DETAILS
    // =========================

    @Query("""
        SELECT i
        FROM StockTransferItem i
        JOIN FETCH i.product p
        WHERE i.transfer.id = :transferId
        ORDER BY p.id ASC
        """)
    List<StockTransferItem> findItemsWithProducts(
            @Param("transferId") Long transferId
    );

    // =========================
    // TOTAL QUANTITIES
    // =========================

    @Query("""
        SELECT COALESCE(SUM(i.quantity), 0)
        FROM StockTransferItem i
        WHERE i.transfer.id = :transferId
        """)
    Long sumQuantityByTransfer(
            @Param("transferId") Long transferId
    );

    @Query("""
        SELECT COALESCE(SUM(i.quantity), 0)
        FROM StockTransferItem i
        WHERE i.product.id = :productId
        AND i.transfer.status = :status
        """)
    Long sumQuantityByProductAndStatus(
            @Param("productId") Long productId,
            @Param("status") TransferStatus status
    );

    // =========================
    // OUTGOING TRANSFERS
    // =========================

    @Query("""
        SELECT COALESCE(SUM(i.quantity), 0)
        FROM StockTransferItem i
        WHERE i.transfer.sourceWarehouse.id = :warehouseId
        AND i.product.id = :productId
        AND i.transfer.status = :status
        """)
    Long sumOutgoingQuantity(
            @Param("warehouseId") Long warehouseId,
            @Param("productId") Long productId,
            @Param("status") TransferStatus status
    );

    // =========================
    // INCOMING TRANSFERS
    // =========================

    @Query("""
        SELECT COALESCE(SUM(i.quantity), 0)
        FROM StockTransferItem i
        WHERE i.transfer.destinationWarehouse.id = :warehouseId
        AND i.product.id = :productId
        AND i.transfer.status = :status
        """)
    Long sumIncomingQuantity(
            @Param("warehouseId") Long warehouseId,
            @Param("productId") Long productId,
            @Param("status") TransferStatus status
    );

    // =========================
    // DATE STATISTICS
    // =========================

    @Query("""
        SELECT COALESCE(SUM(i.quantity), 0)
        FROM StockTransferItem i
        WHERE i.transfer.status = :status
        AND i.transfer.completedAt >= :startDate
        AND i.transfer.completedAt < :endDate
        """)
    Long sumTransferredQuantityBetweenDates(
            @Param("status") TransferStatus status,
            @Param("startDate") Instant startDate,
            @Param("endDate") Instant endDate
    );

    // =========================
    // PESSIMISTIC LOCKING
    // =========================

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
        SELECT i
        FROM StockTransferItem i
        WHERE i.transfer.id = :transferId
        ORDER BY i.product.id ASC
        """)
    List<StockTransferItem> findItemsForUpdate(
            @Param("transferId") Long transferId
    );
}