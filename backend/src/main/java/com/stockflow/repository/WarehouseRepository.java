package com.stockflow.repository;

import com.stockflow.entity.Warehouse;

import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface WarehouseRepository
        extends JpaRepository<Warehouse, Long> {

    Optional<Warehouse> findByCode(String code);

    Optional<Warehouse> findByCodeIgnoreCase(String code);

    boolean existsByCodeIgnoreCase(String code);

    boolean existsByCodeIgnoreCaseAndIdNot(
            String code,
            Long id
    );

    List<Warehouse> findAllByOrderByNameAsc();

    List<Warehouse> findByActiveTrueOrderByNameAsc();

    List<Warehouse> findByActiveFalseOrderByNameAsc();

    Optional<Warehouse> findByIdAndActiveTrue(Long id);

    Optional<Warehouse> findByDefaultWarehouseTrue();

    Optional<Warehouse>
    findByDefaultWarehouseTrueAndActiveTrue();

    long countByActiveTrue();

    long countByActiveFalse();

    @Query("""
        SELECT w
        FROM Warehouse w
        WHERE w.active = true
        AND (
            LOWER(w.name) LIKE LOWER(CONCAT('%', :keyword, '%'))
            OR LOWER(w.code) LIKE LOWER(CONCAT('%', :keyword, '%'))
            OR LOWER(w.city) LIKE LOWER(CONCAT('%', :keyword, '%'))
        )
        ORDER BY w.name ASC
        """)
    List<Warehouse> searchActiveWarehouses(
            @Param("keyword") String keyword
    );

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
        SELECT w
        FROM Warehouse w
        WHERE w.id = :id
        """)
    Optional<Warehouse> findByIdForUpdate(
            @Param("id") Long id
    );

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
        SELECT w
        FROM Warehouse w
        WHERE w.defaultWarehouse = true
        """)
    Optional<Warehouse> findDefaultForUpdate();

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
        SELECT w
        FROM Warehouse w
        WHERE w.id IN :ids
        ORDER BY w.id ASC
        """)
    List<Warehouse> findAllByIdsForUpdate(
            @Param("ids") List<Long> ids
    );
    @Query(
            value = """
        SELECT 1
        FROM pg_advisory_xact_lock(74001)
        """,
            nativeQuery = true
    )
    Integer lockDefaultWarehouseChange();
}