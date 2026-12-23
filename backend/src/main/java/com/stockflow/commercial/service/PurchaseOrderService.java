package com.stockflow.commercial.service;

import com.stockflow.commercial.dto.*;
import com.stockflow.commercial.entity.*;
import com.stockflow.commercial.enums.*;
import com.stockflow.commercial.mapper.*;
import com.stockflow.commercial.repository.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.validation.annotation.Validated;
import java.time.Instant;
import java.util.*;

@Service
@RequiredArgsConstructor
@Validated
@Transactional(readOnly = true, isolation = org.springframework.transaction.annotation.Isolation.REPEATABLE_READ)
public class PurchaseOrderService {
    private final PurchaseOrderRepository repository;
    private final PurchaseOrderItemRepository itemRepository;
    private final PurchaseOrderMapper mapper;
    private final PaginationMapper pagination;
    private final CommercialData data;
    private final CommercialAccess access;
    private final DocumentSequenceService sequences;

    @Transactional
    public PurchaseOrderResponse create(@Valid @NotNull PurchaseOrderRequest request) {
        var actor = access.management();
        CommercialRules.unique(request.items(), PurchaseOrderItemRequest::productId);
        var supplier = data.supplier(request.supplierId());
        var warehouse = data.warehouse(request.warehouseId());
        Instant now = Instant.now();
        var order = mapper.toEntity(request, supplier, warehouse, actor, sequences.next(DocumentType.PURCHASE_ORDER, now), now);
        List<PurchaseOrderItem> items = buildLines(order, request);
        mapper.recalculateTotals(order, items);
        repository.saveAndFlush(order);
        itemRepository.saveAllAndFlush(items);
        return mapper.toResponse(order, items, Map.of());
    }

    /** Only drafts are editable; request is a full replacement of draft lines. */
    @Transactional
    public PurchaseOrderResponse update(@NotNull @Positive Long id, @Valid @NotNull PurchaseOrderRequest request) {
        access.management();
        PurchaseOrder order = data.lock(PurchaseOrder.class, id);
        CommercialRules.require(order.getStatus() == PurchaseStatus.DRAFT, "Only draft purchases are editable");
        CommercialRules.unique(request.items(), PurchaseOrderItemRequest::productId);
        order.setSupplier(data.supplier(request.supplierId()));
        order.setWarehouse(data.warehouse(request.warehouseId()));
        List<PurchaseOrderItem> lines = buildLines(order, request);
        itemRepository.deleteAll(data.purchaseItems(id));
        itemRepository.flush();
        mapper.recalculateTotals(order, lines);
        repository.saveAndFlush(order);
        itemRepository.saveAllAndFlush(lines);
        return mapper.toResponse(order, lines, Map.of());
    }

    @Transactional
    public PurchaseOrderResponse confirm(@NotNull @Positive Long id) {
        access.management();
        PurchaseOrder order = data.lock(PurchaseOrder.class, id);
        if (order.getStatus() == PurchaseStatus.DRAFT) {
            data.supplier(order.getSupplier().getId());
            data.warehouse(order.getWarehouse().getId());
            List<PurchaseOrderItem> items = data.purchaseItems(id);
            CommercialRules.require(!items.isEmpty(), "Purchase has no lines");
            items.forEach(item -> data.product(item.getProduct().getId()));
            mapper.recalculateTotals(order, items);
            order.setStatus(PurchaseStatus.CONFIRMED);
            order.setConfirmedAt(Instant.now());
            repository.flush();
        } else {
            CommercialRules.require(order.getStatus() == PurchaseStatus.CONFIRMED, "Purchase cannot be confirmed in this state");
        }
        return full(order);
    }

    @Transactional
    public PurchaseOrderResponse cancel(@NotNull @Positive Long id) {
        access.management();
        PurchaseOrder order = data.lock(PurchaseOrder.class, id);
        if (order.getStatus() == PurchaseStatus.CANCELLED) return full(order);
        CommercialRules.require(order.getStatus() == PurchaseStatus.DRAFT || order.getStatus() == PurchaseStatus.CONFIRMED,
                "Cannot cancel a purchase after receipt");
        CommercialRules.require(data.received(id).values().stream().allMatch(q -> q == 0), "Purchase already received stock");
        CommercialRules.require(data.purchasePaid(id).signum() == 0, "Purchase already has payments");
        order.setStatus(PurchaseStatus.CANCELLED);
        order.setCancelledAt(Instant.now());
        repository.flush();
        return full(order);
    }

    public PurchaseOrderResponse getById(@NotNull @Positive Long id) {
        access.management();
        return full(data.find(PurchaseOrder.class, id));
    }

    public PurchaseOrderSummaryResponse getSummary(@NotNull @Positive Long id) {
        access.actor();
        return summary(data.find(PurchaseOrder.class, id));
    }

    public PageResponse<PurchaseOrderResponse> search(@Valid @NotNull PurchaseSearchRequest filter, @Valid @NotNull PageRequest page) {
        access.management();
        return pagination.toResponse(searchPage(filter, page), this::full);
    }

    public PageResponse<PurchaseOrderSummaryResponse> searchSummaries(@Valid @NotNull PurchaseSearchRequest filter, @Valid @NotNull PageRequest page) {
        access.actor();
        return pagination.toResponse(searchPage(filter, page), this::summary);
    }

    private List<PurchaseOrderItem> buildLines(PurchaseOrder order, PurchaseOrderRequest request) {
        return request.items().stream().map(r -> mapper.toItemEntity(order, r, data.product(r.productId()))).toList();
    }

    private PurchaseOrderResponse full(PurchaseOrder order) {
        return mapper.toResponse(order, data.purchaseItems(order.getId()), data.received(order.getId()));
    }

    private PurchaseOrderSummaryResponse summary(PurchaseOrder order) {
        return mapper.toEmployeeResponse(order, data.purchaseItems(order.getId()), data.received(order.getId()));
    }

    private Page<PurchaseOrder> searchPage(PurchaseSearchRequest f, PageRequest page) {
        Map<String, Object> p = new HashMap<>();
        String where = "";
        String keyword = CommercialRules.keyword(f.keyword());
        if (keyword != null) { where += " and lower(e.reference) like :keyword escape '!'"; p.put("keyword", keyword); }
        if (f.status() != null) { where += " and e.status=:status"; p.put("status", f.status()); }
        if (f.warehouseId() != null) { where += " and e.warehouse.id=:warehouse"; p.put("warehouse", f.warehouseId()); }
        if (f.supplierId() != null) { where += " and e.supplier.id=:supplier"; p.put("supplier", f.supplierId()); }
        return data.page(PurchaseOrder.class, where, p, page);
    }
}
