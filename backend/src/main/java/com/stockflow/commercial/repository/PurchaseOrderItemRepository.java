package com.stockflow.commercial.repository;

import com.stockflow.commercial.entity.PurchaseOrderItem;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface PurchaseOrderItemRepository
        extends JpaRepository<PurchaseOrderItem, Long> {

    List<PurchaseOrderItem> findByPurchaseOrder_IdOrderByIdAsc(
            Long purchaseOrderId
    );

    List<PurchaseOrderItem> findByProduct_Id(
            Long productId
    );

    Optional<PurchaseOrderItem> findByIdAndPurchaseOrder_Id(
            Long id,
            Long purchaseOrderId
    );

    boolean existsByPurchaseOrder_IdAndProduct_Id(
            Long purchaseOrderId,
            Long productId
    );

    long countByPurchaseOrder_Id(Long purchaseOrderId);
}