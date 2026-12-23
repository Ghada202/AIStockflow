package com.stockflow.commercial.service;

import com.stockflow.commercial.dto.PageRequest;
import com.stockflow.commercial.entity.*;
import com.stockflow.entity.Product;
import com.stockflow.entity.Supplier;
import com.stockflow.entity.Warehouse;
import com.stockflow.exception.ResourceNotFoundException;
import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;
import jakarta.persistence.PersistenceContext;
import jakarta.persistence.TypedQuery;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.*;

/** Fixed JPQL fragments only; values are bound parameters. Does not create transactions. */
@Component
public class CommercialData {
    @PersistenceContext
    private EntityManager em;

    <T> T find(Class<T> type, Long id) {
        T result = em.find(type, id);
        if (result == null) throw new ResourceNotFoundException(type.getSimpleName() + " not found: " + id);
        return result;
    }

    <T> T lock(Class<T> type, Long id) {
        T result = em.find(type, id, LockModeType.PESSIMISTIC_WRITE);
        if (result == null) throw new ResourceNotFoundException(type.getSimpleName() + " not found: " + id);
        return result;
    }

    Product product(Long id) {
        Product product = find(Product.class, id);
        CommercialRules.require(product.isActive(), "Product is archived: " + id);
        return product;
    }

    Warehouse warehouse(Long id) {
        Warehouse warehouse = find(Warehouse.class, id);
        CommercialRules.require(warehouse.isActive(), "Warehouse is archived: " + id);
        return warehouse;
    }

    Supplier supplier(Long id) {
        Supplier supplier = find(Supplier.class, id);
        CommercialRules.require(supplier.isActive(), "Supplier is archived: " + id);
        return supplier;
    }

    Customer customer(Long id) {
        Customer customer = find(Customer.class, id);
        CommercialRules.require(Boolean.TRUE.equals(customer.getActive()), "Customer is archived: " + id);
        return customer;
    }

    <T> List<T> list(Class<T> type, String jpql, Map<String, ?> params) {
        TypedQuery<T> query = em.createQuery(jpql, type);
        params.forEach(query::setParameter);
        return query.getResultList();
    }

    <T> Optional<T> single(Class<T> type, String jpql, Map<String, ?> params) {
        List<T> result = list(type, jpql, params);
        if (result.size() > 1) throw new IllegalStateException("Expected unique record");
        return result.stream().findFirst();
    }

    <T> Page<T> page(Class<T> type, String where, Map<String, ?> params, PageRequest page) {
        CommercialRules.require(page != null && page.page() >= 0 && page.size() >= 1 && page.size() <= 100, "Invalid page");
        long offset = (long) page.page() * page.size();
        CommercialRules.require(offset <= Integer.MAX_VALUE, "Page offset too large");
        // Entity names and where clauses are internal constants; not user-supplied.
        String from = " from " + type.getSimpleName() + " e where 1=1 " + where;
        TypedQuery<T> query = em.createQuery("select e" + from + " order by e.id desc", type);
        TypedQuery<Long> count = em.createQuery("select count(e)" + from, Long.class);
        params.forEach((name, value) -> { query.setParameter(name, value); count.setParameter(name, value); });
        var pageable = org.springframework.data.domain.PageRequest.of(page.page(), page.size());
        return new PageImpl<>(query.setFirstResult((int) offset).setMaxResults(page.size()).getResultList(),
                pageable, count.getSingleResult());
    }

    List<PurchaseOrderItem> purchaseItems(Long id) {
        return list(PurchaseOrderItem.class, "select i from PurchaseOrderItem i join fetch i.product where i.purchaseOrder.id=:id order by i.id", Map.of("id", id));
    }

    List<SalesOrderItem> saleItems(Long id) {
        return list(SalesOrderItem.class, "select i from SalesOrderItem i join fetch i.product where i.salesOrder.id=:id order by i.id", Map.of("id", id));
    }

    List<PurchaseReceiptItem> receiptItems(Long id) {
        return list(PurchaseReceiptItem.class, "select i from PurchaseReceiptItem i join fetch i.purchaseOrderItem oi join fetch oi.product where i.purchaseReceipt.id=:id order by i.id", Map.of("id", id));
    }

    List<InvoiceItem> invoiceItems(Long id) {
        return list(InvoiceItem.class, "select i from InvoiceItem i where i.invoice.id=:id order by i.id", Map.of("id", id));
    }

    Map<Long, Long> received(Long purchaseId) {
        List<Object[]> rows = em.createQuery("select i.purchaseOrderItem.id, sum(i.quantity) from PurchaseReceiptItem i where i.purchaseOrder.id=:id group by i.purchaseOrderItem.id", Object[].class)
                .setParameter("id", purchaseId).getResultList();
        Map<Long, Long> result = new HashMap<>();
        for (Object[] row : rows) result.put((Long) row[0], ((Number) row[1]).longValue());
        return result;
    }

    Optional<Invoice> invoiceForSale(Long id) {
        return single(Invoice.class, "select i from Invoice i where i.salesOrder.id=:id", Map.of("id", id));
    }

    Optional<PurchaseReceipt> receiptForKey(Long orderId, String key) {
        return single(PurchaseReceipt.class, "select r from PurchaseReceipt r where r.purchaseOrder.id=:id and r.requestKey=:key", Map.of("id", orderId, "key", key));
    }

    Optional<Payment> paymentForKey(String key) {
        return single(Payment.class, "select p from Payment p where p.requestKey=:key", Map.of("key", key));
    }

    BigDecimal invoicePaid(Long id) {
        return paid("invoice", id);
    }

    BigDecimal purchasePaid(Long id) {
        return paid("purchaseOrder", id);
    }

    private BigDecimal paid(String parent, Long id) {
        BigDecimal result = em.createQuery("select sum(p.amount) from Payment p where p." + parent + ".id=:id", BigDecimal.class)
                .setParameter("id", id).getSingleResult();
        return result == null ? CommercialRules.ZERO : result;
    }

    List<Payment> invoicePayments(Long id) {
        return list(Payment.class, "select p from Payment p where p.invoice.id=:id order by p.id", Map.of("id", id));
    }

    List<Payment> purchasePayments(Long id) {
        return list(Payment.class, "select p from Payment p where p.purchaseOrder.id=:id order by p.id", Map.of("id", id));
    }

    boolean customerCodeExists(String code, Long excludeId) {
        String jpql = "select count(c) from Customer c where upper(c.code)=:code";
        if (excludeId != null) jpql += " and c.id<>:id";
        var query = em.createQuery(jpql, Long.class).setParameter("code", code);
        if (excludeId != null) query.setParameter("id", excludeId);
        return query.getSingleResult() > 0;
    }
}
