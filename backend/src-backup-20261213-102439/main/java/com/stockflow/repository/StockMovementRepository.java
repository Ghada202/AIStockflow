package org.example.stock.repository;
import org.example.stock.entity.StockMovement;
import org.example.stock.enums.MovementType;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Repository;
import java.time.Instant;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
@Repository
public interface StockMovementRepository
        extends JpaRepository<StockMovement, Long> {

    Page<StockMovement> findByProduct_Id(
            Long productId,
            Pageable pageable
    );

    Page<StockMovement> findByUser_Id(
            Long userId,
            Pageable pageable
    );

    Page<StockMovement> findByType(
            MovementType type,
            Pageable pageable
    );

    long countByType(MovementType type);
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
}