package org.example.stock.repository;

import org.example.stock.entity.Supplier;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface SupplierRepository
        extends JpaRepository<Supplier, Long> {

    List<Supplier> findByActiveTrue();

    List<Supplier> findByNameContainingIgnoreCaseAndActiveTrue(
            String name
    );

    long countByActiveTrue();
}
