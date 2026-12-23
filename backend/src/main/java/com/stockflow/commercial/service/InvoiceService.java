package com.stockflow.commercial.service;

import com.stockflow.commercial.dto.*;
import com.stockflow.commercial.entity.*;
import com.stockflow.commercial.enums.*;
import com.stockflow.commercial.mapper.*;
import com.stockflow.commercial.repository.*;
import com.stockflow.entity.User;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.validation.annotation.Validated;
import java.time.Instant;
import java.util.*;

@Service
@RequiredArgsConstructor
@Validated
@Transactional(readOnly = true, isolation = org.springframework.transaction.annotation.Isolation.REPEATABLE_READ)
public class InvoiceService {
    private final InvoiceRepository repository;
    private final InvoiceItemRepository itemRepository;
    private final InvoiceMapper mapper;
    private final PaginationMapper pagination;
    private final CommercialData data;
    private final CommercialAccess access;
    private final DocumentSequenceService sequences;

    /** Internal only: joins sale confirmation transaction. A confirmed sale has exactly one invoice. */
    @Transactional(propagation = Propagation.MANDATORY)
    public Invoice issueForConfirmedSale(@NotNull @Positive Long saleId) {
        User actor = access.actor();
        SalesOrder sale = data.lock(SalesOrder.class, saleId);
        access.requireOwnerOrManagement(actor, sale.getCreatedBy());
        CommercialRules.require(sale.getStatus() == SalesStatus.CONFIRMED, "Invoice requires a confirmed sale");
        var existing = data.invoiceForSale(saleId);
        if (existing.isPresent()) return existing.get();
        var items = data.saleItems(saleId);
        CompanySettings company = data.find(CompanySettings.class, 1L);
        Instant now = Instant.now();
        Invoice invoice = mapper.toEntity(sale, items, company, actor, sequences.next(DocumentType.INVOICE, now), now);
        repository.saveAndFlush(invoice);
        itemRepository.saveAllAndFlush(items.stream().map(i -> mapper.toItemEntity(invoice, i)).toList());
        return invoice;
    }

    public InvoiceResponse getById(@NotNull @Positive Long id) {
        access.actor();
        return response(data.find(Invoice.class, id));
    }

    public InvoiceResponse getBySale(@NotNull @Positive Long saleId) {
        access.actor();
        return response(data.invoiceForSale(saleId).orElseThrow(() -> new com.stockflow.exception.ResourceNotFoundException("Invoice not found for sale: " + saleId)));
    }

    public PageResponse<InvoiceResponse> search(@Valid @NotNull InvoiceSearchRequest f, @Valid @NotNull PageRequest page) {
        access.actor();
        Map<String, Object> p = new HashMap<>();
        String where = "";
        String keyword = CommercialRules.keyword(f.keyword());
        if (keyword != null) { where += " and lower(e.invoiceNumber) like :keyword escape '!'"; p.put("keyword", keyword); }
        if (f.warehouseId() != null) { where += " and e.salesOrder.warehouse.id=:warehouse"; p.put("warehouse", f.warehouseId()); }
        if (f.customerId() != null) { where += " and e.salesOrder.customer.id=:customer"; p.put("customer", f.customerId()); }
        return pagination.toResponse(data.page(Invoice.class, where, p, page), this::response);
    }

    private InvoiceResponse response(Invoice invoice) {
        return mapper.toResponse(invoice, data.invoiceItems(invoice.getId()), data.invoicePaid(invoice.getId()));
    }
}
