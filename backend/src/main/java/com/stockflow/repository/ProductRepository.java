package com.stockflow.repository;

import com.stockflow.entity.Product;
import com.stockflow.dto.dashboard.CategoryStockResponse;

import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.math.BigDecimal;

@Repository
public interface ProductRepository
        extends JpaRepository<Product, Long> {

    // ==========================================
    // SKU AND BARCODE
    // ==========================================

    Optional<Product> findBySku(String sku);

    Optional<Product> findBySkuIgnoreCase(String sku);

    Optional<Product> findByBarcode(String barcode);

    Optional<Product> findByBarcodeAndActiveTrue(
            String barcode
    );

    // ==========================================
    // UNIQUENESS VALIDATION
    // ==========================================

    boolean existsBySku(String sku);

    boolean existsBySkuIgnoreCase(String sku);

    boolean existsBySkuAndIdNot(
            String sku,
            Long id
    );

    boolean existsBySkuIgnoreCaseAndIdNot(
            String sku,
            Long id
    );

    boolean existsByBarcode(String barcode);

    boolean existsByBarcodeAndIdNot(
            String barcode,
            Long id
    );

    // ==========================================
    // PRODUCT LISTS
    // ==========================================

    List<Product> findAllByOrderByNameAsc();

    List<Product> findByActiveTrue();

    List<Product> findByActiveTrueOrderByNameAsc();

    List<Product> findByActiveFalseOrderByNameAsc();

    // ==========================================
    // CATEGORY FILTERS
    // ==========================================

    // Legacy API

    List<Product> findByCategory_IdAndActiveTrue(
            Long categoryId
    );

    // StockFlow V5

    List<Product> findByCategoryIdAndActiveTrue(
            Long categoryId
    );

    boolean existsByCategory_IdAndActiveTrue(
            Long categoryId
    );

    // ==========================================
    // SUPPLIER FILTERS
    // ==========================================

    // Legacy API

    List<Product> findBySupplier_IdAndActiveTrue(
            Long supplierId
    );

    // StockFlow V5

    List<Product> findBySupplierIdAndActiveTrue(
            Long supplierId
    );

    boolean existsBySupplier_IdAndActiveTrue(
            Long supplierId
    );

    // ==========================================
    // PRODUCT SEARCH
    // ==========================================

    List<Product> findByNameContainingIgnoreCaseAndActiveTrue(
            String name
    );

    @Query("""
        SELECT p
        FROM Product p
        WHERE p.active = true
        AND (
            LOWER(p.name)
                LIKE LOWER(CONCAT('%', :keyword, '%'))
            OR LOWER(p.sku)
                LIKE LOWER(CONCAT('%', :keyword, '%'))
            OR LOWER(p.barcode)
                LIKE LOWER(CONCAT('%', :keyword, '%'))
        )
        ORDER BY p.name ASC
        """)
    List<Product> searchActiveProducts(
            @Param("keyword") String keyword
    );

    // ==========================================
    // QUANTITY FILTER
    // ==========================================

    List<Product> findByActiveTrueAndQuantity(
            Integer quantity
    );

    // ==========================================
    // PRODUCT COUNTERS
    // ==========================================

    long countByActiveTrue();

    long countByActiveFalse();

    long countByActiveTrueAndQuantityGreaterThan(
            Integer quantity
    );

    long countByActiveTrueAndQuantity(
            Integer quantity
    );

    // ==========================================
    // LEGACY LOW STOCK PRODUCTS
    // ==========================================

    @Query("""
        SELECT p
        FROM Product p
        WHERE p.active = true
        AND p.quantity > 0
        AND p.quantity <= p.minStock
        """)
    List<Product> findLowStockProducts();

    @Query("""
        SELECT COUNT(p)
        FROM Product p
        WHERE p.active = true
        AND p.quantity > 0
        AND p.quantity <= p.minStock
        """)
    long countLowStockProducts();

    // ==========================================
    // GLOBAL LOW STOCK PRODUCTS - V5
    // ==========================================

    @Query("""
        SELECT p
        FROM Product p
        WHERE p.active = true
        AND p.quantity > 0
        AND p.quantity <= p.minStock
        ORDER BY p.quantity ASC, p.name ASC
        """)
    List<Product> findGlobalLowStockProducts();

    // ==========================================
    // GLOBAL OUT OF STOCK PRODUCTS - V5
    // ==========================================

    @Query("""
        SELECT p
        FROM Product p
        WHERE p.active = true
        AND p.quantity = 0
        ORDER BY p.name ASC
        """)
    List<Product> findGlobalOutOfStockProducts();

    // ==========================================
    // GLOBAL STOCK QUANTITY
    // ==========================================

    @Query("""
        SELECT COALESCE(SUM(p.quantity), 0)
        FROM Product p
        WHERE p.active = true
        """)
    long sumActiveStockQuantity();

    // ==========================================
    // GLOBAL STOCK VALUE
    // ==========================================

    @Query("""
        SELECT COALESCE(
            SUM(p.purchasePrice * p.quantity), 0
        )
        FROM Product p
        WHERE p.active = true
        """)
    BigDecimal calculateTotalStockValue();

    // ==========================================
    // PESSIMISTIC LOCKING - SINGLE PRODUCT
    // ==========================================

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
        SELECT p
        FROM Product p
        WHERE p.id = :id
        """)
    Optional<Product> findByIdForUpdate(
            @Param("id") Long id
    );

    // ==========================================
    // PESSIMISTIC LOCKING - MULTIPLE PRODUCTS
    // ==========================================

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
        SELECT p
        FROM Product p
        WHERE p.id IN :ids
        ORDER BY p.id ASC
        """)
    List<Product> findAllByIdsForUpdate(
            @Param("ids") List<Long> ids
    );

    // ==========================================
    // GLOBAL AVAILABLE PRODUCTS
    // ==========================================

    @Query("""
        SELECT COUNT(p)
        FROM Product p
        WHERE p.active = true
        AND p.quantity > 0
        """)
    long countGlobalAvailableProducts();

    // ==========================================
    // GLOBAL HEALTHY PRODUCTS
    // ==========================================

    @Query("""
        SELECT COUNT(p)
        FROM Product p
        WHERE p.active = true
        AND p.quantity > p.minStock
        """)
    long countGlobalHealthyProducts();

    // ==========================================
    // GLOBAL LOW STOCK COUNTER
    // ==========================================

    @Query("""
        SELECT COUNT(p)
        FROM Product p
        WHERE p.active = true
        AND p.quantity > 0
        AND p.quantity <= p.minStock
        """)
    long countGlobalLowStockProducts();

    // ==========================================
    // GLOBAL OUT OF STOCK COUNTER
    // ==========================================

    @Query("""
        SELECT COUNT(p)
        FROM Product p
        WHERE p.active = true
        AND p.quantity = 0
        """)
    long countGlobalOutOfStockProducts();

    // ==========================================
    // CATEGORY STOCK STATISTICS
    // ==========================================

    @Query("""
        SELECT new com.stockflow.dto.dashboard.CategoryStockResponse(
            c.id,
            c.name,
            COUNT(p.id),
            COALESCE(SUM(p.quantity), 0L),
            COALESCE(SUM(p.purchasePrice * p.quantity), 0)
        )
        FROM Product p
        JOIN p.category c
        WHERE p.active = true
        GROUP BY c.id, c.name
        ORDER BY c.name ASC
        """)
    List<CategoryStockResponse> getCategoryStockStatistics();
}