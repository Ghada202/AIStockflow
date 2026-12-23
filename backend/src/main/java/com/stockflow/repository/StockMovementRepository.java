package com.stockflow.repository;

import com.stockflow.entity.StockMovement;
import com.stockflow.enums.MovementType;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.List;

@Repository
public interface StockMovementRepository
        extends JpaRepository<StockMovement, Long> {

    // ==========================================
    // PRODUCT FILTERS
    // ==========================================

    // Legacy API
    Page<StockMovement> findByProduct_Id(
            Long productId,
            Pageable pageable
    );

    // StockFlow V5
    Page<StockMovement> findByProductId(
            Long productId,
            Pageable pageable
    );

    // ==========================================
    // USER FILTERS
    // ==========================================

    // Legacy API
    Page<StockMovement> findByUser_Id(
            Long userId,
            Pageable pageable
    );

    // StockFlow V5
    Page<StockMovement> findByUserId(
            Long userId,
            Pageable pageable
    );

    // ==========================================
    // MOVEMENT TYPE
    // ==========================================

    Page<StockMovement> findByType(
            MovementType type,
            Pageable pageable
    );

    // ==========================================
    // WAREHOUSE FILTERS
    // ==========================================

    Page<StockMovement> findByWarehouseId(
            Long warehouseId,
            Pageable pageable
    );

    Page<StockMovement> findByWarehouseIdAndProductId(
            Long warehouseId,
            Long productId,
            Pageable pageable
    );

    Page<StockMovement> findByWarehouseIdAndType(
            Long warehouseId,
            MovementType type,
            Pageable pageable
    );

    // ==========================================
    // TRANSFER FILTERS
    // ==========================================

    Page<StockMovement> findByTransferId(
            Long transferId,
            Pageable pageable
    );

    Page<StockMovement> findByTransferIsNull(
            Pageable pageable
    );

    // ==========================================
    // DATE FILTER
    // ==========================================

    Page<StockMovement>
    findByCreatedAtGreaterThanEqualAndCreatedAtLessThan(
            Instant startDate,
            Instant endDate,
            Pageable pageable
    );

    // ==========================================
    // COUNTERS
    // ==========================================

    long countByWarehouseId(Long warehouseId);

    long countByType(MovementType type);

    long countByTransferId(Long transferId);

    // ==========================================
    // GLOBAL MOVEMENT QUANTITIES
    // Includes internal transfers
    // ==========================================

    @Query("""
        SELECT COALESCE(SUM(m.quantity), 0)
        FROM StockMovement m
        WHERE m.type = :type
        AND m.createdAt >= :startDate
        AND m.createdAt < :endDate
        """)
    long sumQuantityByTypeAndPeriod(
            @Param("type") MovementType type,
            @Param("startDate") Instant startDate,
            @Param("endDate") Instant endDate
    );

    // ==========================================
    // WAREHOUSE MOVEMENT QUANTITIES
    // ==========================================

    @Query("""
        SELECT COALESCE(SUM(m.quantity), 0)
        FROM StockMovement m
        WHERE m.warehouse.id = :warehouseId
        AND m.type = :type
        AND m.createdAt >= :startDate
        AND m.createdAt < :endDate
        """)
    Long sumQuantityByWarehouseAndTypeBetweenDates(
            @Param("warehouseId") Long warehouseId,
            @Param("type") MovementType type,
            @Param("startDate") Instant startDate,
            @Param("endDate") Instant endDate
    );

    // ==========================================
    // EXTERNAL MOVEMENTS
    // Excludes internal warehouse transfers
    // ==========================================

    @Query("""
        SELECT COALESCE(SUM(m.quantity), 0)
        FROM StockMovement m
        WHERE m.type = :type
        AND m.transfer IS NULL
        AND m.createdAt >= :startDate
        AND m.createdAt < :endDate
        """)
    Long sumExternalMovements(
            @Param("type") MovementType type,
            @Param("startDate") Instant startDate,
            @Param("endDate") Instant endDate
    );

    // ==========================================
    // WAREHOUSE DASHBOARD MOVEMENTS
    // Includes internal transfers
    // ==========================================

    @Query("""
        SELECT COALESCE(SUM(m.quantity), 0)
        FROM StockMovement m
        WHERE m.warehouse.id = :warehouseId
        AND m.type = :type
        AND m.createdAt >= :startDate
        AND m.createdAt < :endDate
        """)
    Long sumMovementsByWarehouse(
            @Param("warehouseId") Long warehouseId,
            @Param("type") MovementType type,
            @Param("startDate") Instant startDate,
            @Param("endDate") Instant endDate
    );

    // ==========================================
    // LEGACY MOVEMENTS
    // StockFlow V1 - V4 compatibility
    // ==========================================

    @Query("""
        SELECT m
        FROM StockMovement m
        WHERE m.warehouse IS NULL
        """)
    Page<StockMovement> findLegacyMovements(
            Pageable pageable
    );

    // ==========================================
    // GLOBAL DASHBOARD DAILY MOVEMENTS
    // ==========================================

    @Query(value = """
        SELECT
            CAST(
                m.created_at AT TIME ZONE 'Africa/Tunis'
                AS DATE
            ) AS movement_day,

            COALESCE(SUM(
                CASE
                    WHEN m.type = 'IN'
                    AND m.transfer_id IS NULL
                    THEN m.quantity
                    ELSE 0
                END
            ), 0) AS entries,

            COALESCE(SUM(
                CASE
                    WHEN m.type = 'OUT'
                    AND m.transfer_id IS NULL
                    THEN m.quantity
                    ELSE 0
                END
            ), 0) AS exits,

            COUNT(*) FILTER (
                WHERE m.type = 'ADJUSTMENT'
            ) AS adjustments,

            COALESCE(SUM(
                CASE
                    WHEN m.type = 'OUT'
                    AND m.transfer_id IS NOT NULL
                    THEN m.quantity
                    ELSE 0
                END
            ), 0) AS transferred_units

        FROM stock_movements m

        WHERE m.created_at >= :startDate
        AND m.created_at < :endDate

        GROUP BY 1
        ORDER BY 1
        """, nativeQuery = true)
    List<Object[]> dashboardDailyGlobalMovements(
            @Param("startDate") Instant startDate,
            @Param("endDate") Instant endDate
    );

    // ==========================================
    // WAREHOUSE DASHBOARD DAILY MOVEMENTS
    // ==========================================

    @Query(value = """
        SELECT
            CAST(
                m.created_at AT TIME ZONE 'Africa/Tunis'
                AS DATE
            ) AS movement_day,

            COALESCE(SUM(
                CASE
                    WHEN m.type = 'IN'
                    THEN m.quantity
                    ELSE 0
                END
            ), 0) AS entries,

            COALESCE(SUM(
                CASE
                    WHEN m.type = 'OUT'
                    THEN m.quantity
                    ELSE 0
                END
            ), 0) AS exits,

            COUNT(*) FILTER (
                WHERE m.type = 'ADJUSTMENT'
            ) AS adjustments,

            COALESCE(SUM(
                CASE
                    WHEN m.transfer_id IS NOT NULL
                    AND m.type IN ('IN', 'OUT')
                    THEN m.quantity
                    ELSE 0
                END
            ), 0) AS transferred_units

        FROM stock_movements m

        WHERE m.warehouse_id = :warehouseId
        AND m.created_at >= :startDate
        AND m.created_at < :endDate

        GROUP BY 1
        ORDER BY 1
        """, nativeQuery = true)
    List<Object[]> dashboardDailyWarehouseMovements(
            @Param("warehouseId") Long warehouseId,
            @Param("startDate") Instant startDate,
            @Param("endDate") Instant endDate
    );
}