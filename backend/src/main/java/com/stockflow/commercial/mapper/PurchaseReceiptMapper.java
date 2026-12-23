package com.stockflow.commercial.mapper;

import com.stockflow.commercial.dto.*;
import com.stockflow.commercial.entity.PurchaseOrder;
import com.stockflow.commercial.entity.PurchaseOrderItem;
import com.stockflow.commercial.entity.PurchaseReceipt;
import com.stockflow.commercial.entity.PurchaseReceiptItem;
import com.stockflow.entity.User;
import org.springframework.stereotype.Component;
import java.time.Instant;
import java.util.List;
import java.util.Objects;

@Component
public class PurchaseReceiptMapper {

    public PurchaseReceipt toEntity(PurchaseOrder order, PurchaseReceiptRequest request,
                                    User actor, String reference, Instant now) {
        PurchaseReceipt receipt = new PurchaseReceipt();
        receipt.setPurchaseOrder(Objects.requireNonNull(order));
        receipt.setReceivedBy(Objects.requireNonNull(actor));
        receipt.setReference(MappingSupport.required(reference, "reference"));
        // Request keys are opaque and must be preserved for idempotency.
        if (request.requestKey() == null || request.requestKey().isBlank()) throw new IllegalArgumentException("requestKey is required");
        receipt.setRequestKey(request.requestKey());
        receipt.setReceivedAt(Objects.requireNonNull(now));
        return receipt;
    }

    /** Service must already lock the order and validate cumulative remaining quantity. */
    public PurchaseReceiptItem toItemEntity(PurchaseReceipt receipt, PurchaseReceiptItemRequest request,
                                            PurchaseOrderItem orderItem) {
        MappingSupport.matches(request.purchaseOrderItemId(), orderItem.getId(), "purchaseOrderItemId");
        MappingSupport.belongsTo(receipt.getPurchaseOrder(), orderItem.getPurchaseOrder(), PurchaseOrder::getId, "receipt item");
        int quantity = MappingSupport.positive(request.quantity(), "quantity");
        if (quantity > MappingSupport.positive(orderItem.getQuantity(), "ordered quantity")) {
            throw new IllegalArgumentException("Receipt quantity exceeds ordered quantity");
        }
        PurchaseReceiptItem item = new PurchaseReceiptItem();
        item.setPurchaseReceipt(receipt);
        item.setPurchaseOrder(receipt.getPurchaseOrder());
        item.setPurchaseOrderItem(orderItem);
        item.setQuantity(quantity);
        return item;
    }

    public PurchaseReceiptItemResponse toItemResponse(PurchaseReceiptItem item) {
        PurchaseOrderItem ordered = item.getPurchaseOrderItem();
        return new PurchaseReceiptItemResponse(item.getId(), ordered.getId(), ordered.getProduct().getId(),
                ordered.getProductName(), ordered.getProductSku(), item.getQuantity());
    }

    public PurchaseReceiptResponse toResponse(PurchaseReceipt receipt, List<PurchaseReceiptItem> items) {
        PurchaseOrder order = receipt.getPurchaseOrder();
        List<PurchaseReceiptItem> copy = MappingSupport.distinct(items,
                item -> item.getPurchaseOrderItem().getId(), "purchaseOrderItemId");
        for (PurchaseReceiptItem item : copy) {
            MappingSupport.belongsTo(receipt, item.getPurchaseReceipt(), PurchaseReceipt::getId, "receipt item");
            MappingSupport.belongsTo(order, item.getPurchaseOrder(), PurchaseOrder::getId, "receipt order");
            MappingSupport.belongsTo(order, item.getPurchaseOrderItem().getPurchaseOrder(), PurchaseOrder::getId, "ordered item");
        }
        return new PurchaseReceiptResponse(receipt.getId(), receipt.getReference(), order.getId(),
                order.getWarehouse().getId(), receipt.getReceivedBy().getId(), receipt.getReceivedAt(),
                copy.stream().map(this::toItemResponse).toList());
    }

    public PurchaseReceiptResponse toEmployeeResponse(PurchaseReceipt receipt, List<PurchaseReceiptItem> items) {
        return toResponse(receipt, items);
    }
}
