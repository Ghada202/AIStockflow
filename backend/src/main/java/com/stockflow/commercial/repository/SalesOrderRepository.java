package com.stockflow.commercial.repository;

import com.stockflow.commercial.entity.SalesOrder;
import com.stockflow.commercial.enums.SalesStatus;

import jakarta.persistence.LockModeType;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Optional;

@Repository
public interface SalesOrderRepository
        extends JpaRepository<SalesOrder, Long> {

    Optional<SalesOrder> findByReference(String reference);

    boolean existsByReference(String reference);

    Page<SalesOrder> findByStatus(
            SalesStatus status,
            Pageable pageable
    );

    Page<SalesOrder> findByCustomer_Id(
            Long customerId,
            Pageable pageable
    );

    Page<SalesOrder> findByWarehouse_Id(
            Long warehouseId,
            Pageable pageable
    );

    Page<SalesOrder> findByCreatedBy_Id(
            Long userId,
            Pageable pageable
    );

    Page<SalesOrder> findByWarehouse_IdAndStatus(
            Long warehouseId,
            SalesStatus status,
            Pageable pageable
    );

    long countByStatus(SalesStatus status);

    long countByWarehouse_Id(Long warehouseId);

    long countByCustomer_Id(Long customerId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
        SELECT s FROM SalesOrder s
        WHERE s.id = :id
        """)
    Optional<SalesOrder> findByIdForUpdate(
            @Param("id") Long id
    );

    @Query("""
        SELECT s FROM SalesOrder s
        WHERE (:status IS NULL OR s.status = :status)
        AND (:warehouseId IS NULL OR s.warehouse.id = :warehouseId)
        AND (:customerId IS NULL OR s.customer.id = :customerId)
        AND LOWER(s.reference)
            LIKE LOWER(CONCAT('%', :keyword, '%'))
        """)
    Page<SalesOrder> search(
            @Param("keyword") String keyword,
            @Param("status") SalesStatus status,
            @Param("warehouseId") Long warehouseId,
            @Param("customerId") Long customerId,
            Pageable pageable
    );

    @Query("""
        SELECT COALESCE(SUM(s.totalHt), 0)
        FROM SalesOrder s
        WHERE s.status = :status
        AND s.confirmedAt >= :start
        AND s.confirmedAt < :end
        """)
    BigDecimal sumTotalHtByPeriod(
            @Param("status") SalesStatus status,
            @Param("start") Instant start,
            @Param("end") Instant end
    );

    @Query("""
        SELECT COALESCE(SUM(s.totalTtc), 0)
        FROM SalesOrder s
        WHERE s.status = :status
        AND s.confirmedAt >= :start
        AND s.confirmedAt < :end
        AND s.warehouse.id = :warehouseId
        """)
    BigDecimal sumTotalTtcByWarehouseAndPeriod(
            @Param("status") SalesStatus status,
            @Param("warehouseId") Long warehouseId,
            @Param("start") Instant start,
            @Param("end") Instant end
    );
}