package com.stockflow.commercial.repository;

import com.stockflow.commercial.entity.PurchaseReceipt;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

@Repository
public interface PurchaseReceiptRepository
        extends JpaRepository<PurchaseReceipt, Long> {

    Optional<PurchaseReceipt> findByReference(
            String reference
    );

    Optional<PurchaseReceipt> findByRequestKey(
            String requestKey
    );

    boolean existsByRequestKey(String requestKey);

    List<PurchaseReceipt>
    findByPurchaseOrder_IdOrderByReceivedAtDescIdDesc(
            Long purchaseOrderId
    );

    Page<PurchaseReceipt> findByPurchaseOrder_Id(
            Long purchaseOrderId,
            Pageable pageable
    );

    Page<PurchaseReceipt> findByPurchaseOrder_Warehouse_Id(
            Long warehouseId,
            Pageable pageable
    );

    Page<PurchaseReceipt> findByReceivedBy_Id(
            Long userId,
            Pageable pageable
    );

    Page<PurchaseReceipt>
    findByReceivedAtGreaterThanEqualAndReceivedAtLessThan(
            Instant start,
            Instant end,
            Pageable pageable
    );

    long countByPurchaseOrder_Id(Long purchaseOrderId);
}