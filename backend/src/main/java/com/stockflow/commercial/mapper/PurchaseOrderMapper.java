package com.stockflow.commercial.mapper;

import com.stockflow.commercial.dto.*;
import com.stockflow.commercial.entity.PurchaseOrder;
import com.stockflow.commercial.entity.PurchaseOrderItem;
import com.stockflow.commercial.enums.PurchaseStatus;
import com.stockflow.commercial.service.CommercialAmounts;
import com.stockflow.entity.Product;
import com.stockflow.entity.Supplier;
import com.stockflow.entity.User;
import com.stockflow.entity.Warehouse;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Objects;

@Component
public class PurchaseOrderMapper {

    /** Server supplies reference, authenticated actor and resolved warehouse/supplier. */
    public PurchaseOrder toEntity(PurchaseOrderRequest request, Supplier supplier,
                                  Warehouse warehouse, User actor, String reference, Instant now) {
        MappingSupport.matches(request.supplierId(), supplier.getId(), "supplierId");
        MappingSupport.matches(request.warehouseId(), warehouse.getId(), "warehouseId");
        PurchaseOrder order = new PurchaseOrder();
        order.setReference(MappingSupport.required(reference, "reference"));
        order.setSupplier(supplier);
        order.setWarehouse(warehouse);
        order.setCreatedBy(Objects.requireNonNull(actor));
        order.setCreatedAt(Objects.requireNonNull(now));
        order.setStatus(PurchaseStatus.DRAFT);
        order.setTotalHt(MappingSupport.ZERO);
        order.setTotalTax(MappingSupport.ZERO);
        order.setTotalTtc(MappingSupport.ZERO);
        return order;
    }

    /** Copies historical product labels and calculates authoritative line amounts. */
    public PurchaseOrderItem toItemEntity(PurchaseOrder order, PurchaseOrderItemRequest request, Product product) {
        MappingSupport.matches(request.productId(), product.getId(), "productId");
        int quantity = MappingSupport.positive(request.quantity(), "quantity");
        LineAmounts amounts = CommercialAmounts.line(quantity, request.unitPrice(), request.discountRate(), request.taxRate());
        PurchaseOrderItem item = new PurchaseOrderItem();
        item.setPurchaseOrder(Objects.requireNonNull(order));
        item.setProduct(product);
        item.setProductName(product.getName());
        item.setProductSku(product.getSku());
        item.setQuantity(quantity);
        item.setUnitPrice(MappingSupport.money(request.unitPrice(), "unit price"));
        item.setDiscountRate(request.discountRate());
        item.setTaxRate(request.taxRate());
        item.setLineHt(amounts.lineHt());
        item.setLineTax(amounts.lineTax());
        item.setLineTtc(amounts.lineTtc());
        return item;
    }

    /** Use for a complete draft only, not on historical validated orders. */
    public OrderAmounts recalculateTotals(PurchaseOrder order, List<PurchaseOrderItem> items) {
        if (order.getStatus() != PurchaseStatus.DRAFT) throw new IllegalStateException("Only draft totals may be changed");
        OrderAmounts amounts = CommercialAmounts.total(ownedItems(order, items).stream()
                .map(PurchaseOrderMapper::storedLine).toList());
        order.setTotalHt(amounts.totalHt());
        order.setTotalTax(amounts.totalTax());
        order.setTotalTtc(amounts.totalTtc());
        return amounts;
    }

    public PurchaseOrderItemResponse toItemResponse(PurchaseOrderItem item, long received) {
        long remaining = remaining(item, received);
        return new PurchaseOrderItemResponse(item.getId(), item.getProduct().getId(),
                item.getProductName(), item.getProductSku(), item.getQuantity(),
                item.getUnitPrice(), item.getDiscountRate(), item.getTaxRate(),
                item.getLineHt(), item.getLineTax(), item.getLineTtc(), received, remaining);
    }

    public PurchaseOrderItemSummaryResponse toItemSummaryResponse(PurchaseOrderItem item, long received) {
        long remaining = remaining(item, received);
        return new PurchaseOrderItemSummaryResponse(item.getId(), item.getProduct().getId(),
                item.getProductName(), item.getProductSku(), item.getQuantity(), received, remaining);
    }

    /** Management only. Received quantities are aggregated by persisted order item id. */
    public PurchaseOrderResponse toResponse(PurchaseOrder order, List<PurchaseOrderItem> items,
                                            Map<Long, Long> receivedByItemId) {
        List<PurchaseOrderItem> lines = ownedItems(order, items);
        MappingSupport.checkedTotals(lines.stream().map(PurchaseOrderMapper::storedLine).toList(),
                order.getTotalHt(), order.getTotalTax(), order.getTotalTtc());
        List<PurchaseOrderItemResponse> responses = lines.stream()
                .map(item -> toItemResponse(item, received(item, receivedByItemId))).toList();
        return new PurchaseOrderResponse(order.getId(), order.getReference(), order.getWarehouse().getId(),
                order.getCreatedBy().getId(), order.getSupplier().getId(), order.getStatus(),
                order.getTotalHt(), order.getTotalTax(), order.getTotalTtc(), order.getCreatedAt(),
                order.getConfirmedAt(), order.getCancelledAt(), order.getVersion(), responses);
    }

    /** Employee-safe response: no read or exposure of purchase prices, tax or totals. */
    public PurchaseOrderSummaryResponse toSummaryResponse(PurchaseOrder order, List<PurchaseOrderItem> items,
                                                          Map<Long, Long> receivedByItemId) {
        List<PurchaseOrderItemSummaryResponse> responses = ownedItems(order, items).stream()
                .map(item -> toItemSummaryResponse(item, received(item, receivedByItemId))).toList();
        return new PurchaseOrderSummaryResponse(order.getId(), order.getReference(), order.getWarehouse().getId(),
                order.getCreatedBy().getId(), order.getSupplier().getId(), order.getStatus(), order.getCreatedAt(),
                order.getConfirmedAt(), order.getCancelledAt(), order.getVersion(), responses);
    }

    public PurchaseOrderSummaryResponse toEmployeeResponse(PurchaseOrder order, List<PurchaseOrderItem> items,
                                                           Map<Long, Long> receivedByItemId) {
        return toSummaryResponse(order, items, receivedByItemId);
    }

    private static List<PurchaseOrderItem> ownedItems(PurchaseOrder order, List<PurchaseOrderItem> items) {
        List<PurchaseOrderItem> copy = MappingSupport.distinct(items, i -> i.getProduct().getId(), "productId");
        for (PurchaseOrderItem item : copy) {
            MappingSupport.belongsTo(order, item.getPurchaseOrder(), PurchaseOrder::getId, "purchase item");
        }
        return copy;
    }

    private static long received(PurchaseOrderItem item, Map<Long, Long> quantities) {
        Objects.requireNonNull(quantities, "receivedByItemId");
        return item.getId() == null ? 0L : quantities.getOrDefault(item.getId(), 0L);
    }

    private static long remaining(PurchaseOrderItem item, long received) {
        long ordered = MappingSupport.positive(item.getQuantity(), "quantity");
        if (received < 0 || received > ordered) throw new IllegalStateException("Invalid received quantity");
        return ordered - received;
    }

    private static LineAmounts storedLine(PurchaseOrderItem item) {
        return MappingSupport.storedLine(item.getLineHt(), item.getLineTax(), item.getLineTtc());
    }
}
