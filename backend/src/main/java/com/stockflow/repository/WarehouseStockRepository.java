package com.stockflow.repository;

import com.stockflow.entity.WarehouseStock;

import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

@Repository
public interface WarehouseStockRepository
        extends JpaRepository<WarehouseStock, Long> {

    Optional<WarehouseStock> findByWarehouseIdAndProductId(
            Long warehouseId,
            Long productId
    );

    boolean existsByWarehouseIdAndProductId(
            Long warehouseId,
            Long productId
    );

    List<WarehouseStock> findByWarehouseId(Long warehouseId);

    List<WarehouseStock> findByProductId(Long productId);

    List<WarehouseStock> findByWarehouseIdAndQuantityGreaterThan(
            Long warehouseId,
            Integer quantity
    );

    boolean existsByWarehouseIdAndQuantityGreaterThan(
            Long warehouseId,
            Integer quantity
    );

    boolean existsByProductIdAndQuantityGreaterThan(
            Long productId,
            Integer quantity
    );

    long countByWarehouseId(Long warehouseId);

    // =========================
    // STOCK DETAILS
    // =========================

    @Query("""
        SELECT ws
        FROM WarehouseStock ws
        JOIN FETCH ws.product p
        JOIN FETCH ws.warehouse w
        WHERE w.id = :warehouseId
        AND p.active = true
        AND w.active = true
        ORDER BY p.name ASC
        """)
    List<WarehouseStock> findActiveStocksByWarehouse(
            @Param("warehouseId") Long warehouseId
    );

    @Query("""
        SELECT ws
        FROM WarehouseStock ws
        JOIN FETCH ws.product p
        JOIN FETCH ws.warehouse w
        WHERE p.id = :productId
        AND w.active = true
        ORDER BY w.name ASC
        """)
    List<WarehouseStock> findStocksByProduct(
            @Param("productId") Long productId
    );

    // =========================
    // SEARCH
    // =========================

    @Query("""
        SELECT ws
        FROM WarehouseStock ws
        JOIN FETCH ws.product p
        JOIN FETCH ws.warehouse w
        WHERE w.id = :warehouseId
        AND w.active = true
        AND p.active = true
        AND (
            LOWER(p.name) LIKE LOWER(CONCAT('%', :keyword, '%'))
            OR LOWER(p.sku) LIKE LOWER(CONCAT('%', :keyword, '%'))
            OR LOWER(p.barcode) LIKE LOWER(CONCAT('%', :keyword, '%'))
        )
        ORDER BY p.name ASC
        """)
    List<WarehouseStock> searchWarehouseStocks(
            @Param("warehouseId") Long warehouseId,
            @Param("keyword") String keyword
    );

    // =========================
    // LOW STOCK
    // =========================

    @Query("""
        SELECT ws
        FROM WarehouseStock ws
        JOIN FETCH ws.product p
        JOIN FETCH ws.warehouse w
        WHERE ws.quantity > 0
        AND ws.quantity <= ws.minStock
        AND p.active = true
        AND w.active = true
        ORDER BY ws.quantity ASC
        """)
    List<WarehouseStock> findLowStocks();

    @Query("""
        SELECT ws
        FROM WarehouseStock ws
        JOIN FETCH ws.product p
        JOIN FETCH ws.warehouse w
        WHERE w.id = :warehouseId
        AND ws.quantity > 0
        AND ws.quantity <= ws.minStock
        AND p.active = true
        AND w.active = true
        ORDER BY ws.quantity ASC
        """)
    List<WarehouseStock> findLowStocksByWarehouse(
            @Param("warehouseId") Long warehouseId
    );

    // =========================
    // OUT OF STOCK
    // =========================

    @Query("""
        SELECT ws
        FROM WarehouseStock ws
        JOIN FETCH ws.product p
        JOIN FETCH ws.warehouse w
        WHERE ws.quantity = 0
        AND p.active = true
        AND w.active = true
        ORDER BY p.name ASC
        """)
    List<WarehouseStock> findOutOfStocks();

    @Query("""
        SELECT ws
        FROM WarehouseStock ws
        JOIN FETCH ws.product p
        JOIN FETCH ws.warehouse w
        WHERE w.id = :warehouseId
        AND ws.quantity = 0
        AND p.active = true
        AND w.active = true
        ORDER BY p.name ASC
        """)
    List<WarehouseStock> findOutOfStocksByWarehouse(
            @Param("warehouseId") Long warehouseId
    );

    // =========================
    // GLOBAL STOCK
    // =========================

    @Query("""
        SELECT COALESCE(SUM(ws.quantity), 0)
        FROM WarehouseStock ws
        WHERE ws.product.id = :productId
        """)
    Long sumQuantityByProduct(
            @Param("productId") Long productId
    );

    @Query("""
        SELECT COALESCE(SUM(ws.quantity), 0)
        FROM WarehouseStock ws
        WHERE ws.warehouse.id = :warehouseId
        AND ws.product.active = true
        AND ws.warehouse.active = true
        """)
    Long sumQuantityByWarehouse(
            @Param("warehouseId") Long warehouseId
    );

    @Query("""
        SELECT COALESCE(SUM(ws.quantity), 0)
        FROM WarehouseStock ws
        WHERE ws.product.active = true
        AND ws.warehouse.active = true
        """)
    Long sumTotalQuantity();

    // =========================
    // STOCK VALUE
    // =========================

    @Query("""
        SELECT COALESCE(
            SUM(ws.quantity * ws.product.purchasePrice), 0
        )
        FROM WarehouseStock ws
        WHERE ws.warehouse.id = :warehouseId
        AND ws.product.active = true
        AND ws.warehouse.active = true
        """)
    BigDecimal calculateWarehouseStockValue(
            @Param("warehouseId") Long warehouseId
    );

    @Query("""
        SELECT COALESCE(
            SUM(ws.quantity * ws.product.purchasePrice), 0
        )
        FROM WarehouseStock ws
        WHERE ws.product.active = true
        AND ws.warehouse.active = true
        """)
    BigDecimal calculateGlobalStockValue();

    // =========================
    // DASHBOARD STATISTICS
    // =========================

    @Query("""
        SELECT COUNT(ws)
        FROM WarehouseStock ws
        WHERE ws.warehouse.id = :warehouseId
        AND ws.quantity > 0
        AND ws.product.active = true
        AND ws.warehouse.active = true
        """)
    long countAvailableProducts(
            @Param("warehouseId") Long warehouseId
    );

    @Query("""
        SELECT COUNT(ws)
        FROM WarehouseStock ws
        WHERE ws.warehouse.id = :warehouseId
        AND ws.quantity > 0
        AND ws.quantity <= ws.minStock
        AND ws.product.active = true
        AND ws.warehouse.active = true
        """)
    long countLowStockProducts(
            @Param("warehouseId") Long warehouseId
    );

    @Query("""
        SELECT COUNT(ws)
        FROM WarehouseStock ws
        WHERE ws.warehouse.id = :warehouseId
        AND ws.quantity = 0
        AND ws.product.active = true
        AND ws.warehouse.active = true
        """)
    long countOutOfStockProducts(
            @Param("warehouseId") Long warehouseId
    );

    // =========================
    // PESSIMISTIC LOCKING
    // =========================

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
        SELECT ws
        FROM WarehouseStock ws
        WHERE ws.warehouse.id = :warehouseId
        AND ws.product.id = :productId
        """)
    Optional<WarehouseStock> findStockForUpdate(
            @Param("warehouseId") Long warehouseId,
            @Param("productId") Long productId
    );

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
        SELECT ws
        FROM WarehouseStock ws
        WHERE ws.product.id = :productId
        ORDER BY ws.warehouse.id ASC
        """)
    List<WarehouseStock> findProductStocksForUpdate(
            @Param("productId") Long productId
    );

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
        SELECT ws
        FROM WarehouseStock ws
        WHERE ws.warehouse.id = :warehouseId
        ORDER BY ws.product.id ASC
        """)
    List<WarehouseStock> findWarehouseStocksForUpdate(
            @Param("warehouseId") Long warehouseId
    );
    @Query("""
    SELECT COUNT(ws)
    FROM WarehouseStock ws
    WHERE ws.warehouse.id = :warehouseId
    AND ws.product.active = true
    AND ws.warehouse.active = true
    """)
    long countActiveProductsByWarehouse(
            @Param("warehouseId") Long warehouseId
    );
    @Query("""
    SELECT ws
    FROM WarehouseStock ws
    JOIN FETCH ws.product p
    JOIN FETCH ws.warehouse w
    WHERE ws.id = :id
    """)
    Optional<WarehouseStock> findDetailsById(
            @Param("id") Long id
    );

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
    SELECT ws
    FROM WarehouseStock ws
    WHERE ws.id = :id
    """)
    Optional<WarehouseStock> findByIdForUpdate(
            @Param("id") Long id
    );
    @Query("""
    SELECT COALESCE(SUM(ws.quantity), 0)
    FROM WarehouseStock ws
    WHERE ws.product.active = true
    AND ws.warehouse.active = true
    """)
    Long dashboardTotalUnits();
    @Query("""
    SELECT COALESCE(
        SUM(ws.quantity * ws.product.purchasePrice),
        0
    )
    FROM WarehouseStock ws
    WHERE ws.product.active = true
    AND ws.warehouse.active = true
    """)
    BigDecimal dashboardTotalStockValue();
    @Query("""
    SELECT COUNT(ws)
    FROM WarehouseStock ws
    WHERE ws.warehouse.id = :warehouseId
    AND ws.product.active = true
    AND ws.warehouse.active = true
    """)
    long dashboardCountProductsByWarehouse(
            @Param("warehouseId") Long warehouseId
    );
    @Query("""
    SELECT COALESCE(SUM(ws.quantity), 0)
    FROM WarehouseStock ws
    WHERE ws.warehouse.id = :warehouseId
    AND ws.product.active = true
    AND ws.warehouse.active = true
    """)
    Long dashboardUnitsByWarehouse(
            @Param("warehouseId") Long warehouseId
    );
    @Query("""
    SELECT COALESCE(
        SUM(ws.quantity * ws.product.purchasePrice),
        0
    )
    FROM WarehouseStock ws
    WHERE ws.warehouse.id = :warehouseId
    AND ws.product.active = true
    AND ws.warehouse.active = true
    """)
    BigDecimal dashboardValueByWarehouse(
            @Param("warehouseId") Long warehouseId
    );
    @Query("""
    SELECT COUNT(ws)
    FROM WarehouseStock ws
    WHERE ws.warehouse.id = :warehouseId
    AND ws.product.active = true
    AND ws.warehouse.active = true
    AND ws.quantity > 0
    """)
    long dashboardAvailableByWarehouse(
            @Param("warehouseId") Long warehouseId
    );
    @Query("""
    SELECT COUNT(ws)
    FROM WarehouseStock ws
    WHERE ws.warehouse.id = :warehouseId
    AND ws.product.active = true
    AND ws.warehouse.active = true
    AND ws.quantity > ws.minStock
    """)
    long dashboardHealthyByWarehouse(
            @Param("warehouseId") Long warehouseId
    );
    @Query("""
    SELECT COUNT(ws)
    FROM WarehouseStock ws
    WHERE ws.warehouse.id = :warehouseId
    AND ws.product.active = true
    AND ws.warehouse.active = true
    AND ws.quantity > 0
    AND ws.quantity <= ws.minStock
    """)
    long dashboardLowStockByWarehouse(
            @Param("warehouseId") Long warehouseId
    );
    @Query("""
    SELECT COUNT(ws)
    FROM WarehouseStock ws
    WHERE ws.warehouse.id = :warehouseId
    AND ws.product.active = true
    AND ws.warehouse.active = true
    AND ws.quantity = 0
    """)
    long dashboardOutOfStockByWarehouse(
            @Param("warehouseId") Long warehouseId
    );
    @Query("""
    SELECT COUNT(ws)
    FROM WarehouseStock ws
    WHERE ws.product.active = true
    AND ws.warehouse.active = true
    AND ws.quantity > 0
    AND ws.quantity <= ws.minStock
    """)
    long dashboardCountLocalLowStock();

    @Query("""
    SELECT COUNT(ws)
    FROM WarehouseStock ws
    WHERE ws.product.active = true
    AND ws.warehouse.active = true
    AND ws.quantity = 0
    """)
    long dashboardCountLocalOutOfStock();
}