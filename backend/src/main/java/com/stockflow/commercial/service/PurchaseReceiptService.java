package com.stockflow.commercial.service;

import com.stockflow.commercial.dto.*;
import com.stockflow.commercial.entity.*;
import com.stockflow.commercial.enums.*;
import com.stockflow.commercial.mapper.PurchaseReceiptMapper;
import com.stockflow.commercial.repository.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.validation.annotation.Validated;
import java.time.Instant;
import java.util.*;

@Service
@RequiredArgsConstructor
@Validated
@Transactional(readOnly = true, isolation = org.springframework.transaction.annotation.Isolation.REPEATABLE_READ)
public class PurchaseReceiptService {
    private final PurchaseReceiptRepository repository;
    private final PurchaseReceiptItemRepository itemRepository;
    private final PurchaseOrderRepository purchaseRepository;
    private final PurchaseReceiptMapper mapper;
    private final CommercialData data;
    private final CommercialAccess access;
    private final CommercialStockGateway stock;
    private final DocumentSequenceService sequences;

    @Transactional
    public PurchaseReceiptResponse receive(@NotNull @Positive Long purchaseId, @Valid @NotNull PurchaseReceiptRequest request) {
        var actor = access.actor();
        String key = CommercialRules.key(request.requestKey());
        Map<Long, PurchaseReceiptItemRequest> requested = CommercialRules.unique(request.items(), PurchaseReceiptItemRequest::purchaseOrderItemId);
        PurchaseOrder order = data.lock(PurchaseOrder.class, purchaseId);

        var existing = data.receiptForKey(purchaseId, key);
        if (existing.isPresent()) {
            List<PurchaseReceiptItem> lines = data.receiptItems(existing.get().getId());
            Map<Long, Integer> quantities = new HashMap<>();
            for (var line : lines) quantities.put(line.getPurchaseOrderItem().getId(), line.getQuantity());
            Map<Long, Integer> retry = new HashMap<>();
            requested.forEach((id, line) -> retry.put(id, line.quantity()));
            CommercialRules.require(quantities.equals(retry), "Receipt request key has a different payload");
            return mapper.toResponse(existing.get(), lines);
        }

        stock.requireEnabled();
        CommercialRules.require(order.getStatus() == PurchaseStatus.CONFIRMED || order.getStatus() == PurchaseStatus.PARTIALLY_RECEIVED,
                "Purchase must be confirmed and not completely received");
        data.warehouse(order.getWarehouse().getId());
        List<PurchaseOrderItem> ordered = data.purchaseItems(purchaseId);
        Map<Long, PurchaseOrderItem> byId = CommercialRules.unique(ordered, PurchaseOrderItem::getId);
        Map<Long, Long> received = new HashMap<>(data.received(purchaseId));
        for (var item : ordered) {
            long alreadyReceived = received.getOrDefault(item.getId(), 0L);
            CommercialRules.require(alreadyReceived >= 0 && alreadyReceived <= item.getQuantity(), "Existing purchase receipt totals are inconsistent");
        }
        // Validate every line before any stock movement.
        for (var line : requested.values()) {
            var item = byId.get(line.purchaseOrderItemId());
            CommercialRules.require(item != null, "Receipt item is not part of the selected purchase");
            data.product(item.getProduct().getId());
            long previous = received.getOrDefault(item.getId(), 0L);
            long quantity = CommercialRules.quantity(line.quantity());
            CommercialRules.require(previous >= 0 && quantity <= (long) item.getQuantity() - previous,
                    "Received quantity exceeds remaining purchase quantity");
        }

        Instant now = Instant.now();
        var receipt = mapper.toEntity(order, request, actor, sequences.next(DocumentType.PURCHASE_RECEIPT, now), now);
        repository.saveAndFlush(receipt);
        List<PurchaseReceiptItem> items = new ArrayList<>();
        for (var line : requested.values()) {
            var item = byId.get(line.purchaseOrderItemId());
            items.add(mapper.toItemEntity(receipt, line, item));
            received.merge(item.getId(), (long) line.quantity(), Long::sum);
        }
        // Stable product order reduces conflicts for commercial multi-line operations.
        items.sort(Comparator.comparing(i -> i.getPurchaseOrderItem().getProduct().getId()));
        for (var item : items) {
            stock.receive(order.getWarehouse().getId(), item.getPurchaseOrderItem().getProduct().getId(),
                    item.getQuantity(), receipt.getReference(), actor.getId());
        }
        itemRepository.saveAllAndFlush(items);
        boolean complete = ordered.stream().allMatch(i -> received.getOrDefault(i.getId(), 0L) == i.getQuantity().longValue());
        order.setStatus(complete ? PurchaseStatus.RECEIVED : PurchaseStatus.PARTIALLY_RECEIVED);
        purchaseRepository.flush();
        return mapper.toResponse(receipt, items);
    }

    public PurchaseReceiptResponse getById(@NotNull @Positive Long id) {
        access.actor();
        return mapper.toEmployeeResponse(data.find(PurchaseReceipt.class, id), data.receiptItems(id));
    }

    public List<PurchaseReceiptResponse> getByPurchase(@NotNull @Positive Long purchaseId) {
        access.actor();
        data.find(PurchaseOrder.class, purchaseId);
        return data.list(PurchaseReceipt.class, "select r from PurchaseReceipt r where r.purchaseOrder.id=:id order by r.id", Map.of("id", purchaseId))
                .stream().map(r -> mapper.toEmployeeResponse(r, data.receiptItems(r.getId()))).toList();
    }
}
