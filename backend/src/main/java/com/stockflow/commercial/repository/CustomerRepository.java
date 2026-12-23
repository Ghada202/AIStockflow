package com.stockflow.commercial.repository;

import com.stockflow.commercial.entity.Customer;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface CustomerRepository
        extends JpaRepository<Customer, Long> {

    Optional<Customer> findByCode(String code);

    boolean existsByCodeIgnoreCase(String code);

    boolean existsByCodeIgnoreCaseAndIdNot(
            String code, Long id);

    Optional<Customer> findByIdAndActiveTrue(Long id);

    Page<Customer> findByActiveTrue(Pageable pageable);

    Page<Customer> findByActiveFalse(Pageable pageable);

    Page<Customer> findByActive(
            Boolean active, Pageable pageable);

    long countByActiveTrue();

    long countByActiveFalse();

    @Query("""
        SELECT c FROM Customer c
        WHERE (:active IS NULL OR c.active = :active)
        AND (
            LOWER(c.name) LIKE LOWER(CONCAT('%', :keyword, '%'))
            OR LOWER(c.code) LIKE LOWER(CONCAT('%', :keyword, '%'))
            OR LOWER(c.email) LIKE LOWER(CONCAT('%', :keyword, '%'))
            OR c.phone LIKE CONCAT('%', :keyword, '%')
            OR LOWER(c.taxNumber) LIKE LOWER(CONCAT('%', :keyword, '%'))
        )
        """)
    Page<Customer> search(
            @Param("keyword") String keyword,
            @Param("active") Boolean active,
            Pageable pageable
    );
}