package com.stockflow.commercial.mapper;

import com.stockflow.commercial.dto.*;
import com.stockflow.commercial.entity.Customer;
import com.stockflow.commercial.entity.Invoice;
import com.stockflow.commercial.entity.SalesOrder;
import com.stockflow.commercial.entity.SalesOrderItem;
import com.stockflow.commercial.enums.SalesStatus;
import com.stockflow.commercial.service.CommercialAmounts;
import com.stockflow.entity.Product;
import com.stockflow.entity.User;
import com.stockflow.entity.Warehouse;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Objects;

@Component
public class SalesOrderMapper {

    public SalesOrder toEntity(SalesOrderRequest request, Customer customer, Warehouse warehouse,
                               User actor, String reference, Instant now) {
        MappingSupport.matches(request.customerId(), customer.getId(), "customerId");
        MappingSupport.matches(request.warehouseId(), warehouse.getId(), "warehouseId");
        SalesOrder order = new SalesOrder();
        order.setReference(MappingSupport.required(reference, "reference"));
        order.setCustomer(customer);
        order.setWarehouse(warehouse);
        order.setCreatedBy(Objects.requireNonNull(actor));
        order.setStatus(SalesStatus.DRAFT);
        order.setCreatedAt(Objects.requireNonNull(now));
        order.setTotalHt(MappingSupport.ZERO);
        order.setTotalTax(MappingSupport.ZERO);
        order.setTotalTtc(MappingSupport.ZERO);
        return order;
    }

    /** Prices and rates must come from the server's approved pricing/tax policy. */
    public SalesOrderItem toItemEntity(SalesOrder order, SalesOrderItemRequest request, Product product,
                                       BigDecimal unitPrice, BigDecimal discountRate, BigDecimal taxRate) {
        MappingSupport.matches(request.productId(), product.getId(), "productId");
        int quantity = MappingSupport.positive(request.quantity(), "quantity");
        LineAmounts amounts = CommercialAmounts.line(quantity, unitPrice, discountRate, taxRate);
        SalesOrderItem item = new SalesOrderItem();
        item.setSalesOrder(Objects.requireNonNull(order));
        item.setProduct(product);
        item.setProductName(product.getName());
        item.setProductSku(product.getSku());
        item.setQuantity(quantity);
        item.setUnitPrice(MappingSupport.money(unitPrice, "unit price"));
        item.setDiscountRate(discountRate);
        item.setTaxRate(taxRate);
        item.setLineHt(amounts.lineHt());
        item.setLineTax(amounts.lineTax());
        item.setLineTtc(amounts.lineTtc());
        // Cost snapshot is set by the confirmation service, not by the client or draft mapper.
        return item;
    }

    public OrderAmounts recalculateTotals(SalesOrder order, List<SalesOrderItem> items) {
        if (order.getStatus() != SalesStatus.DRAFT) throw new IllegalStateException("Only draft totals may be changed");
        OrderAmounts amounts = CommercialAmounts.total(ownedItems(order, items).stream()
                .map(SalesOrderMapper::storedLine).toList());
        order.setTotalHt(amounts.totalHt());
        order.setTotalTax(amounts.totalTax());
        order.setTotalTtc(amounts.totalTtc());
        return amounts;
    }

    /** Sale price is visible to employees; cost and gross profit are not. */
    public SalesOrderItemResponse toItemResponse(SalesOrderItem item) {
        return new SalesOrderItemResponse(item.getId(), item.getProduct().getId(), item.getProductName(),
                item.getProductSku(), item.getQuantity(), item.getUnitPrice(), item.getDiscountRate(),
                item.getTaxRate(), item.getLineHt(), item.getLineTax(), item.getLineTtc());
    }

    public SalesOrderItemManagementResponse toManagementItemResponse(SalesOrderItem item) {
        BigDecimal cost = item.getUnitCost();
        BigDecimal profit = null;
        if (cost != null) {
            cost = MappingSupport.money(cost, "unit cost");
            if (item.getSalesOrder().getStatus() == SalesStatus.CONFIRMED) {
                profit = MappingSupport.money(item.getLineHt(), "line HT")
                        .subtract(cost.multiply(BigDecimal.valueOf(MappingSupport.positive(item.getQuantity(), "quantity"))));
            }
        }
        return new SalesOrderItemManagementResponse(toItemResponse(item), cost, profit);
    }

    /** Pass the existing invoice or null if not issued. Items must be complete. */
    public SalesOrderResponse toResponse(SalesOrder order, List<SalesOrderItem> items, Invoice invoice) {
        List<SalesOrderItem> lines = ownedItems(order, items);
        MappingSupport.checkedTotals(lines.stream().map(SalesOrderMapper::storedLine).toList(),
                order.getTotalHt(), order.getTotalTax(), order.getTotalTtc());
        if (invoice != null) {
            MappingSupport.belongsTo(order, invoice.getSalesOrder(), SalesOrder::getId, "invoice");
        }
        return new SalesOrderResponse(order.getId(), order.getReference(), order.getWarehouse().getId(),
                order.getCreatedBy().getId(), order.getCustomer().getId(), order.getStatus(),
                order.getTotalHt(), order.getTotalTax(), order.getTotalTtc(), order.getCreatedAt(),
                order.getConfirmedAt(), order.getCancelledAt(), order.getVersion(),
                invoice == null ? null : invoice.getId(), lines.stream().map(this::toItemResponse).toList());
    }

    public SalesOrderResponse toEmployeeResponse(SalesOrder order, List<SalesOrderItem> items, Invoice invoice) {
        return toResponse(order, items, invoice);
    }

    /** Management only. Unknown (or not realized) profit is null, loss may be negative. */
    public SalesOrderManagementResponse toManagementResponse(SalesOrder order, List<SalesOrderItem> items, Invoice invoice) {
        SalesOrderResponse sale = toResponse(order, items, invoice);
        List<SalesOrderItemManagementResponse> financial = items.stream()
                .map(this::toManagementItemResponse).toList();
        BigDecimal totalProfit = null;
        if (order.getStatus() == SalesStatus.CONFIRMED && !financial.isEmpty()
                && financial.stream().allMatch(line -> line.grossProfit() != null)) {
            totalProfit = financial.stream().map(SalesOrderItemManagementResponse::grossProfit)
                    .reduce(MappingSupport.ZERO, BigDecimal::add);
        }
        return new SalesOrderManagementResponse(sale, financial, totalProfit);
    }

    static List<SalesOrderItem> ownedItems(SalesOrder order, List<SalesOrderItem> items) {
        List<SalesOrderItem> copy = MappingSupport.distinct(items, i -> i.getProduct().getId(), "productId");
        for (SalesOrderItem item : copy) {
            MappingSupport.belongsTo(order, item.getSalesOrder(), SalesOrder::getId, "sales item");
        }
        return copy;
    }

    static LineAmounts storedLine(SalesOrderItem item) {
        return MappingSupport.storedLine(item.getLineHt(), item.getLineTax(), item.getLineTtc());
    }
}
