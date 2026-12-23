package com.stockflow.repository;

import com.stockflow.entity.StockTransfer;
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
public interface StockTransferRepository
        extends JpaRepository<StockTransfer, Long> {

    // ==========================================
    // REFERENCE
    // ==========================================

    Optional<StockTransfer> findByReference(
            String reference
    );

    boolean existsByReference(
            String reference
    );

    // ==========================================
    // PAGINATION AND FILTERS
    // ==========================================

    Page<StockTransfer> findByStatus(
            TransferStatus status,
            Pageable pageable
    );

    Page<StockTransfer> findBySourceWarehouseId(
            Long warehouseId,
            Pageable pageable
    );

    Page<StockTransfer> findByDestinationWarehouseId(
            Long warehouseId,
            Pageable pageable
    );

    Page<StockTransfer> findByUserId(
            Long userId,
            Pageable pageable
    );

    // ==========================================
    // COUNTERS
    // ==========================================

    long countByStatus(
            TransferStatus status
    );

    long countBySourceWarehouseId(
            Long warehouseId
    );

    long countByDestinationWarehouseId(
            Long warehouseId
    );

    // ==========================================
    // RECENT TRANSFERS
    // ==========================================

    List<StockTransfer> findTop10ByOrderByCreatedAtDesc();

    // ==========================================
    // TRANSFER DETAILS
    // ==========================================

    @Query("""
        SELECT DISTINCT t
        FROM StockTransfer t
        JOIN FETCH t.sourceWarehouse
        JOIN FETCH t.destinationWarehouse
        JOIN FETCH t.user
        LEFT JOIN FETCH t.completedBy
        LEFT JOIN FETCH t.items i
        LEFT JOIN FETCH i.product
        WHERE t.id = :id
        """)
    Optional<StockTransfer> findDetailsById(
            @Param("id") Long id
    );

    // ==========================================
    // WAREHOUSE TRANSFERS
    // ==========================================

    @Query("""
        SELECT t
        FROM StockTransfer t
        WHERE (
            t.sourceWarehouse.id = :warehouseId
            OR t.destinationWarehouse.id = :warehouseId
        )
        """)
    Page<StockTransfer> findByWarehouse(
            @Param("warehouseId") Long warehouseId,
            Pageable pageable
    );

    @Query("""
        SELECT t
        FROM StockTransfer t
        WHERE (
            t.sourceWarehouse.id = :warehouseId
            OR t.destinationWarehouse.id = :warehouseId
        )
        AND t.status = :status
        """)
    Page<StockTransfer> findByWarehouseAndStatus(
            @Param("warehouseId") Long warehouseId,
            @Param("status") TransferStatus status,
            Pageable pageable
    );

    // ==========================================
    // SEARCH TRANSFERS
    // ==========================================

    @Query("""
        SELECT t
        FROM StockTransfer t
        WHERE LOWER(t.reference)
            LIKE LOWER(CONCAT('%', :keyword, '%'))
        OR LOWER(t.sourceWarehouse.name)
            LIKE LOWER(CONCAT('%', :keyword, '%'))
        OR LOWER(t.destinationWarehouse.name)
            LIKE LOWER(CONCAT('%', :keyword, '%'))
        """)
    Page<StockTransfer> searchTransfers(
            @Param("keyword") String keyword,
            Pageable pageable
    );

    // ==========================================
    // DATE FILTER
    // ==========================================

    @Query("""
        SELECT t
        FROM StockTransfer t
        WHERE t.createdAt >= :startDate
        AND t.createdAt < :endDate
        """)
    Page<StockTransfer> findTransfersBetweenDates(
            @Param("startDate") Instant startDate,
            @Param("endDate") Instant endDate,
            Pageable pageable
    );

    // ==========================================
    // COMPLETED TRANSFER STATISTICS
    // ==========================================

    @Query("""
        SELECT COUNT(t)
        FROM StockTransfer t
        WHERE t.status = :status
        AND t.completedAt >= :startDate
        AND t.completedAt < :endDate
        """)
    long countCompletedTransfersBetweenDates(
            @Param("status") TransferStatus status,
            @Param("startDate") Instant startDate,
            @Param("endDate") Instant endDate
    );

    // ==========================================
    // WAREHOUSE TRANSFER STATISTICS
    // ==========================================

    @Query("""
        SELECT COUNT(t)
        FROM StockTransfer t
        WHERE (
            t.sourceWarehouse.id = :warehouseId
            OR t.destinationWarehouse.id = :warehouseId
        )
        AND t.status = :status
        """)
    long countByWarehouseAndStatus(
            @Param("warehouseId") Long warehouseId,
            @Param("status") TransferStatus status
    );

    // ==========================================
    // PESSIMISTIC LOCKING
    // ==========================================

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
        SELECT t
        FROM StockTransfer t
        WHERE t.id = :id
        """)
    Optional<StockTransfer> findByIdForUpdate(
            @Param("id") Long id
    );
}