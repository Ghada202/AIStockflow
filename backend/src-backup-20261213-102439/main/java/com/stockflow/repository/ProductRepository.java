package org.example.stock.repository;

import org.example.stock.entity.Product;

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

    Optional<Product> findBySku(String sku);

    Optional<Product> findByBarcode(String barcode);

    boolean existsBySku(String sku);

    boolean existsBySkuAndIdNot(String sku, Long id);

    boolean existsByBarcode(String barcode);

    boolean existsByBarcodeAndIdNot(
            String barcode,
            Long id
    );

    List<Product> findByActiveTrue();

    List<Product> findByCategory_IdAndActiveTrue(
            Long categoryId
    );

    List<Product> findBySupplier_IdAndActiveTrue(
            Long supplierId
    );

    boolean existsByCategory_IdAndActiveTrue(
            Long categoryId
    );

    boolean existsBySupplier_IdAndActiveTrue(
            Long supplierId
    );

    List<Product> findByNameContainingIgnoreCaseAndActiveTrue(
            String name
    );

    List<Product> findByActiveTrueAndQuantity(
            Integer quantity
    );

    long countByActiveTrue();
    long countByActiveTrueAndQuantityGreaterThan(
            Integer quantity
    );
    long countByActiveTrueAndQuantity(Integer quantity);


    @Query("""
        SELECT p FROM Product p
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
    @Query("""
    SELECT COALESCE(SUM(p.quantity), 0)
    FROM Product p
    WHERE p.active = true
    """)
    long sumActiveStockQuantity();
    @Query("""
    SELECT COALESCE(
        SUM(p.purchasePrice * p.quantity), 0
    )
    FROM Product p
    WHERE p.active = true
    """)
    BigDecimal calculateTotalStockValue();

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT p FROM Product p WHERE p.id = :id")
    Optional<Product> findByIdForUpdate(
            @Param("id") Long id
    );
}