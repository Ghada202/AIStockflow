package com.stockflow.commercial.mapper;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.stockflow.commercial.dto.*;
import com.stockflow.commercial.entity.*;
import com.stockflow.commercial.enums.PaymentStatus;
import com.stockflow.commercial.enums.SalesStatus;
import com.stockflow.entity.User;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Objects;

@Component
public class InvoiceMapper {
    private final ObjectMapper objectMapper;

    public InvoiceMapper(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    // Versioned snapshot schema for the future PDF renderer. No entities, costs or user data.
    public record CustomerSnapshot(int schemaVersion, String code, String name, String taxNumber, String address) {}
    public record CompanySnapshot(int schemaVersion, String legalName, String taxNumber,
                                  String address, String email, String phone, String currency) {}

    /** Internal issuance only. Service enforces single issuance and supplies locked, confirmed sale. */
    public Invoice toEntity(SalesOrder sale, List<SalesOrderItem> items, CompanySettings company,
                            User actor, String invoiceNumber, Instant issuedAt) {
        if (sale.getStatus() != SalesStatus.CONFIRMED) throw new IllegalStateException("Invoice requires a confirmed sale");
        if (!Long.valueOf(1L).equals(company.getId()) || !"TND".equals(company.getCurrency())) {
            throw new IllegalArgumentException("Invalid company settings");
        }
        List<SalesOrderItem> lines = SalesOrderMapper.ownedItems(sale, items);
        if (lines.isEmpty()) throw new IllegalArgumentException("Invoice requires at least one item");
        OrderAmounts totals = MappingSupport.checkedTotals(lines.stream().map(SalesOrderMapper::storedLine).toList(),
                sale.getTotalHt(), sale.getTotalTax(), sale.getTotalTtc());
        Customer customer = sale.getCustomer();
        Invoice invoice = new Invoice();
        invoice.setSalesOrder(sale);
        invoice.setInvoiceNumber(MappingSupport.required(invoiceNumber, "invoiceNumber"));
        invoice.setIssuedBy(Objects.requireNonNull(actor));
        invoice.setIssuedAt(Objects.requireNonNull(issuedAt));
        invoice.setCurrency(company.getCurrency());
        invoice.setCustomerSnapshot(json(new CustomerSnapshot(1, customer.getCode(),
                MappingSupport.required(customer.getName(), "customer name"), customer.getTaxNumber(), customer.getAddress())));
        invoice.setCompanySnapshot(json(new CompanySnapshot(1,
                MappingSupport.required(company.getLegalName(), "legalName"),
                MappingSupport.required(company.getTaxNumber(), "taxNumber"),
                MappingSupport.required(company.getAddress(), "address"),
                company.getEmail(), company.getPhone(), company.getCurrency())));
        invoice.setTotalHt(totals.totalHt());
        invoice.setTotalTax(totals.totalTax());
        invoice.setTotalTtc(totals.totalTtc());
        return invoice;
    }

    /** Copy the confirmed sale's snapshots; never reprice from Product. */
    public InvoiceItem toItemEntity(Invoice invoice, SalesOrderItem saleItem) {
        MappingSupport.belongsTo(invoice.getSalesOrder(), saleItem.getSalesOrder(), SalesOrder::getId, "invoice item");
        InvoiceItem item = new InvoiceItem();
        item.setInvoice(invoice);
        item.setProductName(saleItem.getProductName());
        item.setProductSku(saleItem.getProductSku());
        item.setQuantity(saleItem.getQuantity());
        item.setUnitPrice(saleItem.getUnitPrice());
        item.setDiscountRate(saleItem.getDiscountRate());
        item.setTaxRate(saleItem.getTaxRate());
        item.setLineHt(saleItem.getLineHt());
        item.setLineTax(saleItem.getLineTax());
        item.setLineTtc(saleItem.getLineTtc());
        return item;
    }

    public InvoiceItemResponse toItemResponse(InvoiceItem item) {
        return new InvoiceItemResponse(item.getId(), item.getProductName(), item.getProductSku(),
                item.getQuantity(), item.getUnitPrice(), item.getDiscountRate(), item.getTaxRate(),
                item.getLineHt(), item.getLineTax(), item.getLineTtc());
    }

    /** paidAmount is the invoice-scoped SUM(payment.amount); null means no rows. */
    public InvoiceResponse toResponse(Invoice invoice, List<InvoiceItem> items, BigDecimal paidAmount) {
        List<InvoiceItem> lines = List.copyOf(items);
        if (lines.isEmpty()) throw new IllegalStateException("Invoice requires at least one line");
        java.util.Set<Long> seen = new java.util.HashSet<>();
        for (InvoiceItem item : lines) {
            MappingSupport.belongsTo(invoice, item.getInvoice(), Invoice::getId, "invoice item");
            if (item.getId() != null && !seen.add(item.getId())) {
                throw new IllegalArgumentException("Duplicate invoice item");
            }
        }
        OrderAmounts totals = MappingSupport.checkedTotals(lines.stream()
                        .map(item -> MappingSupport.storedLine(item.getLineHt(), item.getLineTax(), item.getLineTtc())).toList(),
                invoice.getTotalHt(), invoice.getTotalTax(), invoice.getTotalTtc());
        BigDecimal paid = normalizedPaid(paidAmount);
        BigDecimal remaining = totals.totalTtc().subtract(paid);
        PaymentStatus status = paymentStatus(totals.totalTtc(), paid);
        return new InvoiceResponse(invoice.getId(), invoice.getInvoiceNumber(), invoice.getSalesOrder().getId(),
                invoice.getIssuedBy().getId(), invoice.getIssuedAt(), invoice.getCustomerSnapshot(),
                invoice.getCompanySnapshot(), invoice.getCurrency(), totals.totalHt(), totals.totalTax(),
                totals.totalTtc(), paid, remaining, status, lines.stream().map(this::toItemResponse).toList());
    }

    /** Employee access is permitted only to authorized sales invoices; DTO has no cost or margin. */
    public InvoiceResponse toEmployeeResponse(Invoice invoice, List<InvoiceItem> items, BigDecimal paidAmount) {
        return toResponse(invoice, items, paidAmount);
    }

    public PaymentStatus paymentStatus(BigDecimal totalTtc, BigDecimal paidAmount) {
        BigDecimal total = MappingSupport.money(totalTtc, "invoice total");
        BigDecimal paid = normalizedPaid(paidAmount);
        if (paid.compareTo(total) > 0) throw new IllegalStateException("Invoice overpaid");
        if (paid.compareTo(total) == 0) return PaymentStatus.PAID;
        return paid.signum() == 0 ? PaymentStatus.UNPAID : PaymentStatus.PARTIALLY_PAID;
    }

    private static BigDecimal normalizedPaid(BigDecimal paidAmount) {
        return paidAmount == null ? MappingSupport.ZERO : MappingSupport.money(paidAmount, "paidAmount");
    }

    private String json(Object snapshot) {
        try {
            return objectMapper.writeValueAsString(snapshot);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("Could not serialize invoice snapshot", e);
        }
    }
}
