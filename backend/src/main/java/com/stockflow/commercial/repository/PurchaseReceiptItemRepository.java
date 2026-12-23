package com.stockflow.commercial.repository;

import com.stockflow.commercial.entity.PurchaseReceiptItem;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface PurchaseReceiptItemRepository
        extends JpaRepository<PurchaseReceiptItem, Long> {

    List<PurchaseReceiptItem> findByPurchaseReceipt_IdOrderByIdAsc(
            Long receiptId
    );

    List<PurchaseReceiptItem> findByPurchaseOrderItem_Id(
            Long purchaseOrderItemId
    );

    List<PurchaseReceiptItem> findByPurchaseOrder_Id(
            Long purchaseOrderId
    );

    @Query("""
        SELECT COALESCE(SUM(r.quantity), 0)
        FROM PurchaseReceiptItem r
        WHERE r.purchaseOrderItem.id = :itemId
        """)
    Long sumReceivedQuantityByItemId(
            @Param("itemId") Long itemId
    );

    @Query("""
        SELECT COALESCE(SUM(r.quantity), 0)
        FROM PurchaseReceiptItem r
        WHERE r.purchaseOrder.id = :purchaseOrderId
        """)
    Long sumReceivedQuantityByPurchaseOrderId(
            @Param("purchaseOrderId") Long purchaseOrderId
    );
}