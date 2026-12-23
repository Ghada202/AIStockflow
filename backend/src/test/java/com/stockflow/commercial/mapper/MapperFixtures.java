package com.stockflow.commercial.mapper;

import com.stockflow.commercial.dto.*;
import com.stockflow.commercial.entity.*;
import com.stockflow.commercial.enums.*;
import com.stockflow.entity.Product;
import com.stockflow.entity.Supplier;
import com.stockflow.entity.User;
import com.stockflow.entity.Warehouse;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import static org.mockito.Mockito.*;

final class MapperFixtures {
    static final Instant NOW = Instant.parse("2026-01-10T09:00:00Z");
    private MapperFixtures() {}

    static BigDecimal bd(String n) { return new BigDecimal(n); }

    static User actor() {
        User user = mock(User.class);
        when(user.getId()).thenReturn(7L);
        return user;
    }

    static Warehouse warehouse() {
        Warehouse warehouse = mock(Warehouse.class);
        when(warehouse.getId()).thenReturn(3L);
        return warehouse;
    }

    static Supplier supplier() {
        Supplier supplier = mock(Supplier.class);
        when(supplier.getId()).thenReturn(4L);
        return supplier;
    }

    static Product product() {
        Product product = mock(Product.class);
        when(product.getId()).thenReturn(5L);
        when(product.getName()).thenReturn("Keyboard");
        when(product.getSku()).thenReturn("KB-001");
        return product;
    }

    static Customer customer() {
        Customer customer = new CustomerMapper().toEntity(
                new CustomerRequest("C-001", "Example Customer", "TAX-01", "client@example.com", "12345678", "Tunis"), NOW);
        customer.setId(2L);
        return customer;
    }

    static CompanySettings company() {
        return new CompanySettingsMapper().toEntity(
                new CompanySettingsRequest("Example Company", "TAX-02", "Tunis", "sales@example.com", null, "TND"));
    }

    static PurchaseOrder purchase() {
        PurchaseOrder order = new PurchaseOrderMapper().toEntity(
                new PurchaseOrderRequest(4L, 3L, List.of(purchaseLineRequest())),
                supplier(), warehouse(), actor(), "PO-1", NOW);
        order.setId(11L);
        order.setVersion(0L);
        return order;
    }

    static PurchaseOrderItemRequest purchaseLineRequest() {
        return new PurchaseOrderItemRequest(5L, 10, bd("2.555"), bd("10"), bd("19"));
    }

    static PurchaseOrderItem purchaseLine(PurchaseOrder order) {
        PurchaseOrderMapper mapper = new PurchaseOrderMapper();
        PurchaseOrderItem item = mapper.toItemEntity(order, purchaseLineRequest(), product());
        item.setId(12L);
        mapper.recalculateTotals(order, List.of(item));
        return item;
    }

    static SalesOrder sale() {
        SalesOrder order = new SalesOrderMapper().toEntity(
                new SalesOrderRequest(2L, 3L, List.of(new SalesOrderItemRequest(5L, 2))),
                customer(), warehouse(), actor(), "SO-1", NOW);
        order.setId(21L);
        order.setVersion(0L);
        return order;
    }

    static SalesOrderItem saleLine(SalesOrder sale) {
        SalesOrderMapper mapper = new SalesOrderMapper();
        SalesOrderItem item = mapper.toItemEntity(sale, new SalesOrderItemRequest(5L, 2),
                product(), bd("10.000"), bd("10"), bd("19"));
        item.setId(22L);
        mapper.recalculateTotals(sale, List.of(item));
        return item;
    }

    static Invoice invoice() {
        SalesOrder sale = sale();
        SalesOrderItem line = saleLine(sale);
        sale.setStatus(SalesStatus.CONFIRMED);
        Invoice invoice = new InvoiceMapper(new com.fasterxml.jackson.databind.ObjectMapper())
                .toEntity(sale, List.of(line), company(), actor(), "INV-1", NOW);
        invoice.setId(31L);
        return invoice;
    }
}
