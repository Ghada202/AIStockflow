package com.stockflow.commercial.repository;

import com.stockflow.commercial.entity.PurchaseOrder;
import com.stockflow.commercial.enums.PurchaseStatus;

import jakarta.persistence.LockModeType;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.Optional;

@Repository
public interface PurchaseOrderRepository
        extends JpaRepository<PurchaseOrder, Long> {

    Optional<PurchaseOrder> findByReference(String reference);

    boolean existsByReference(String reference);

    Page<PurchaseOrder> findByStatus(
            PurchaseStatus status,
            Pageable pageable
    );

    Page<PurchaseOrder> findBySupplier_Id(
            Long supplierId,
            Pageable pageable
    );

    Page<PurchaseOrder> findByWarehouse_Id(
            Long warehouseId,
            Pageable pageable
    );

    Page<PurchaseOrder> findByCreatedBy_Id(
            Long userId,
            Pageable pageable
    );

    Page<PurchaseOrder> findByWarehouse_IdAndStatus(
            Long warehouseId,
            PurchaseStatus status,
            Pageable pageable
    );

    Page<PurchaseOrder> findByCreatedAtGreaterThanEqualAndCreatedAtLessThan(
            Instant start,
            Instant end,
            Pageable pageable
    );

    long countByStatus(PurchaseStatus status);

    long countByWarehouse_Id(Long warehouseId);

    long countByWarehouse_IdAndStatus(
            Long warehouseId,
            PurchaseStatus status
    );

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
        SELECT p FROM PurchaseOrder p
        WHERE p.id = :id
        """)
    Optional<PurchaseOrder> findByIdForUpdate(
            @Param("id") Long id
    );

    @Query("""
        SELECT p FROM PurchaseOrder p
        WHERE (:status IS NULL OR p.status = :status)
        AND (:warehouseId IS NULL OR p.warehouse.id = :warehouseId)
        AND (:supplierId IS NULL OR p.supplier.id = :supplierId)
        AND LOWER(p.reference)
            LIKE LOWER(CONCAT('%', :keyword, '%'))
        """)
    Page<PurchaseOrder> search(
            @Param("keyword") String keyword,
            @Param("status") PurchaseStatus status,
            @Param("warehouseId") Long warehouseId,
            @Param("supplierId") Long supplierId,
            Pageable pageable
    );
}