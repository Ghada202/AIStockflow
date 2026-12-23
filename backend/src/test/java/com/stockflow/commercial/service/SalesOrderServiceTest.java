package com.stockflow.commercial.service;

import com.stockflow.commercial.entity.*;
import com.stockflow.commercial.enums.SalesStatus;
import com.stockflow.commercial.mapper.*;
import com.stockflow.commercial.repository.*;
import com.stockflow.exception.BusinessException;
import org.junit.jupiter.api.Test;
import java.util.*;
import static com.stockflow.commercial.service.ServiceFixtures.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class SalesOrderServiceTest {
    private final SalesOrderRepository orders=mock(SalesOrderRepository.class);
    private final SalesOrderItemRepository items=mock(SalesOrderItemRepository.class);
    private final SalesOrderMapper mapper=mock(SalesOrderMapper.class);
    private final CommercialData data=mock(CommercialData.class);
    private final CommercialAccess access=mock(CommercialAccess.class);
    private final CommercialStockGateway stock=mock(CommercialStockGateway.class);
    private final InvoiceService invoices=mock(InvoiceService.class);
    private final SalesOrderService service=new SalesOrderService(orders,items,mapper,mock(PaginationMapper.class),
            mock(CommercialPricingPolicy.class),data,access,mock(DocumentSequenceService.class),stock,invoices);

    @Test void confirmedSaleRetryNeverMovesStockAgain() {
        var order=new SalesOrder();order.setId(2L);order.setCreatedBy(actor());order.setStatus(SalesStatus.CONFIRMED);
        var invoice=new Invoice();invoice.setId(9L);
        var authenticatedActor = actor();
        when(access.actor()).thenReturn(authenticatedActor);
        when(data.lock(SalesOrder.class,2L)).thenReturn(order);
        when(data.invoiceForSale(2L)).thenReturn(Optional.of(invoice));
        when(data.saleItems(2L)).thenReturn(List.of());
        service.confirm(2L);
        verifyNoInteractions(stock,invoices);
        verify(mapper).toEmployeeResponse(order,List.of(),invoice);
    }

    @Test void missingStockPreventsInvoiceAndConfirmation() {
        var order=new SalesOrder();order.setId(2L);order.setReference("SO-1");order.setCreatedBy(actor());order.setStatus(SalesStatus.DRAFT);
        order.setWarehouse(warehouse());var customer=new Customer();customer.setId(4L);order.setCustomer(customer);
        var line=new SalesOrderItem();line.setQuantity(3);line.setProduct(product(5L));line.setSalesOrder(order);
        var authenticatedActor = actor();
        when(access.actor()).thenReturn(authenticatedActor);
        when(data.lock(SalesOrder.class,2L)).thenReturn(order);
        when(data.saleItems(2L)).thenReturn(List.of(line));
        when(data.product(5L)).thenReturn(line.getProduct());
        doThrow(new BusinessException("Insufficient stock")).when(stock).sell(3L,5L,3,"SO-1",7L);
        assertThrows(BusinessException.class,()->service.confirm(2L));
        assertEquals(SalesStatus.DRAFT,order.getStatus());
        verifyNoInteractions(invoices);
        verify(orders,never()).flush();
    }

    @Test void rejectsCancellingConfirmedSale() {
        var order=new SalesOrder();order.setId(2L);order.setCreatedBy(actor());order.setStatus(SalesStatus.CONFIRMED);
        var authenticatedActor = actor();
        when(access.actor()).thenReturn(authenticatedActor);
        when(data.lock(SalesOrder.class,2L)).thenReturn(order);
        assertThrows(BusinessException.class,()->service.cancel(2L));
        verifyNoInteractions(stock,invoices);
    }
}
