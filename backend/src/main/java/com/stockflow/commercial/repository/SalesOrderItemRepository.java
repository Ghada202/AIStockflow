package com.stockflow.commercial.repository;

import com.stockflow.commercial.entity.SalesOrderItem;
import com.stockflow.commercial.enums.SalesStatus;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Optional;

@Repository
public interface SalesOrderItemRepository
        extends JpaRepository<SalesOrderItem, Long> {

    List<SalesOrderItem> findBySalesOrder_IdOrderByIdAsc(
            Long salesOrderId
    );

    List<SalesOrderItem> findByProduct_Id(
            Long productId
    );

    Optional<SalesOrderItem> findByIdAndSalesOrder_Id(
            Long id,
            Long salesOrderId
    );

    boolean existsBySalesOrder_IdAndProduct_Id(
            Long salesOrderId,
            Long productId
    );

    long countBySalesOrder_Id(Long salesOrderId);

    @Query("""
        SELECT COALESCE(SUM(i.quantity), 0)
        FROM SalesOrderItem i
        WHERE i.product.id = :productId
        AND i.salesOrder.status = :status
        AND i.salesOrder.confirmedAt >= :start
        AND i.salesOrder.confirmedAt < :end
        """)
    Long sumSoldQuantity(
            @Param("productId") Long productId,
            @Param("status") SalesStatus status,
            @Param("start") Instant start,
            @Param("end") Instant end
    );

    @Query("""
        SELECT COALESCE(SUM(i.lineHt), 0)
        FROM SalesOrderItem i
        WHERE i.product.id = :productId
        AND i.salesOrder.status = :status
        """)
    BigDecimal sumRevenueByProduct(
            @Param("productId") Long productId,
            @Param("status") SalesStatus status
    );

    @Query("""
        SELECT COALESCE(
            SUM(i.lineHt - (i.unitCost * i.quantity)), 0
        )
        FROM SalesOrderItem i
        WHERE i.salesOrder.status = :status
        AND i.salesOrder.confirmedAt >= :start
        AND i.salesOrder.confirmedAt < :end
        """)
    BigDecimal sumGrossProfit(
            @Param("status") SalesStatus status,
            @Param("start") Instant start,
            @Param("end") Instant end
    );

    @Query("""
        SELECT COALESCE(
            SUM(i.lineHt - (i.unitCost * i.quantity)), 0
        )
        FROM SalesOrderItem i
        WHERE i.salesOrder.status = :status
        AND i.salesOrder.warehouse.id = :warehouseId
        AND i.salesOrder.confirmedAt >= :start
        AND i.salesOrder.confirmedAt < :end
        """)
    BigDecimal sumGrossProfitByWarehouse(
            @Param("status") SalesStatus status,
            @Param("warehouseId") Long warehouseId,
            @Param("start") Instant start,
            @Param("end") Instant end
    );
}