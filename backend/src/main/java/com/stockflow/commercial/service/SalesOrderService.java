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
public class SalesOrderService {
    private final SalesOrderRepository repository;
    private final SalesOrderItemRepository itemRepository;
    private final SalesOrderMapper mapper;
    private final PaginationMapper pagination;
    private final CommercialPricingPolicy pricing;
    private final CommercialData data;
    private final CommercialAccess access;
    private final DocumentSequenceService sequences;
    private final CommercialStockGateway stock;
    private final InvoiceService invoices;

    @Transactional
    public SalesOrderResponse create(@Valid @NotNull SalesOrderRequest request) {
        var actor = access.actor();
        CommercialRules.unique(request.items(), SalesOrderItemRequest::productId);
        var customer = data.customer(request.customerId());
        var warehouse = data.warehouse(request.warehouseId());
        Instant now = Instant.now();
        SalesOrder order = mapper.toEntity(request, customer, warehouse, actor, sequences.next(DocumentType.SALES_ORDER, now), now);
        List<SalesOrderItem> items = buildLines(order, request);
        mapper.recalculateTotals(order, items);
        repository.saveAndFlush(order);
        itemRepository.saveAllAndFlush(items);
        return mapper.toEmployeeResponse(order, items, null);
    }

    /** Replaces draft lines at current server-side selling prices. */
    @Transactional
    public SalesOrderResponse update(@NotNull @Positive Long id, @Valid @NotNull SalesOrderRequest request) {
        var actor = access.actor();
        SalesOrder order = data.lock(SalesOrder.class, id);
        access.requireOwnerOrManagement(actor, order.getCreatedBy());
        CommercialRules.require(order.getStatus() == SalesStatus.DRAFT, "Only draft sales are editable");
        CommercialRules.unique(request.items(), SalesOrderItemRequest::productId);
        order.setCustomer(data.customer(request.customerId()));
        order.setWarehouse(data.warehouse(request.warehouseId()));
        List<SalesOrderItem> items = buildLines(order, request);
        itemRepository.deleteAll(data.saleItems(id));
        itemRepository.flush();
        mapper.recalculateTotals(order, items);
        repository.saveAndFlush(order);
        itemRepository.saveAllAndFlush(items);
        return mapper.toEmployeeResponse(order, items, null);
    }

    /** Confirm exactly once. Any runtime failure rolls back the entire commercial transaction. */
    @Transactional
    public SalesOrderResponse confirm(@NotNull @Positive Long id) {
        var actor = access.actor();
        SalesOrder order = data.lock(SalesOrder.class, id);
        access.requireOwnerOrManagement(actor, order.getCreatedBy());
        if (order.getStatus() == SalesStatus.CONFIRMED) {
            Invoice invoice = data.invoiceForSale(id).orElseThrow(() -> new IllegalStateException("Confirmed sale is missing invoice"));
            return mapper.toEmployeeResponse(order, data.saleItems(id), invoice);
        }

        stock.requireEnabled();
        CommercialRules.require(order.getStatus() == SalesStatus.DRAFT, "Only a draft sale can be confirmed");
        data.customer(order.getCustomer().getId());
        data.warehouse(order.getWarehouse().getId());
        // Validate company settings before moving stock.
        data.find(CompanySettings.class, 1L);
        List<SalesOrderItem> items = new ArrayList<>(data.saleItems(id));
        CommercialRules.require(!items.isEmpty(), "Sale has no items");
        CommercialRules.unique(items, item -> item.getProduct().getId());
        items.sort(Comparator.comparing(item -> item.getProduct().getId()));
        for (var item : items) {
            var product = data.product(item.getProduct().getId());
            item.setUnitCost(pricing.snapshotCost(product));
        }
        // Honor already saved draft selling prices, not current catalog prices.
        mapper.recalculateTotals(order, items);
        for (var item : items) {
            stock.sell(order.getWarehouse().getId(), item.getProduct().getId(),
                    item.getQuantity(), order.getReference(), actor.getId());
        }
        order.setStatus(SalesStatus.CONFIRMED);
        order.setConfirmedAt(Instant.now());
        repository.flush();
        Invoice invoice = invoices.issueForConfirmedSale(id);
        return mapper.toEmployeeResponse(order, items, invoice);
    }

    @Transactional
    public SalesOrderResponse cancel(@NotNull @Positive Long id) {
        var actor = access.actor();
        SalesOrder order = data.lock(SalesOrder.class, id);
        access.requireOwnerOrManagement(actor, order.getCreatedBy());
        if (order.getStatus() != SalesStatus.CANCELLED) {
            CommercialRules.require(order.getStatus() == SalesStatus.DRAFT, "Confirmed sales require a return/credit-note workflow");
            order.setStatus(SalesStatus.CANCELLED);
            order.setCancelledAt(Instant.now());
            repository.flush();
        }
        return safe(order);
    }

    public SalesOrderResponse getById(@NotNull @Positive Long id) {
        access.actor();
        return safe(data.find(SalesOrder.class, id));
    }

    public SalesOrderManagementResponse getManagementById(@NotNull @Positive Long id) {
        access.management();
        return management(data.find(SalesOrder.class, id));
    }

    public PageResponse<SalesOrderResponse> search(@Valid @NotNull SalesSearchRequest filter, @Valid @NotNull PageRequest page) {
        access.actor();
        return pagination.toResponse(searchPage(filter, page), this::safe);
    }

    public PageResponse<SalesOrderManagementResponse> searchManagement(@Valid @NotNull SalesSearchRequest filter, @Valid @NotNull PageRequest page) {
        access.management();
        return pagination.toResponse(searchPage(filter, page), this::management);
    }

    private List<SalesOrderItem> buildLines(SalesOrder order, SalesOrderRequest request) {
        return request.items().stream().map(r -> {
            var product = data.product(r.productId());
            return mapper.toItemEntity(order, r, product, pricing.sellingPrice(product),
                    pricing.discountRate(product), pricing.taxRate(product));
        }).toList();
    }

    private SalesOrderResponse safe(SalesOrder order) {
        return mapper.toEmployeeResponse(order, data.saleItems(order.getId()), data.invoiceForSale(order.getId()).orElse(null));
    }

    private SalesOrderManagementResponse management(SalesOrder order) {
        return mapper.toManagementResponse(order, data.saleItems(order.getId()), data.invoiceForSale(order.getId()).orElse(null));
    }

    private Page<SalesOrder> searchPage(SalesSearchRequest f, PageRequest page) {
        Map<String, Object> p = new HashMap<>();
        String where = "";
        String keyword = CommercialRules.keyword(f.keyword());
        if (keyword != null) { where += " and lower(e.reference) like :keyword escape '!'"; p.put("keyword", keyword); }
        if (f.status() != null) { where += " and e.status=:status"; p.put("status", f.status()); }
        if (f.customerId() != null) { where += " and e.customer.id=:customer"; p.put("customer", f.customerId()); }
        if (f.warehouseId() != null) { where += " and e.warehouse.id=:warehouse"; p.put("warehouse", f.warehouseId()); }
        return data.page(SalesOrder.class, where, p, page);
    }
}
