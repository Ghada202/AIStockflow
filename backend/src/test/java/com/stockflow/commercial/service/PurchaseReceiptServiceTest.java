package com.stockflow.commercial.service;

import com.stockflow.commercial.dto.*;
import com.stockflow.commercial.entity.*;
import com.stockflow.commercial.enums.*;
import com.stockflow.commercial.mapper.PurchaseReceiptMapper;
import com.stockflow.commercial.repository.*;
import com.stockflow.exception.BusinessException;
import org.junit.jupiter.api.Test;
import java.util.*;
import static com.stockflow.commercial.service.ServiceFixtures.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class PurchaseReceiptServiceTest {
    private final PurchaseReceiptRepository receipts=mock(PurchaseReceiptRepository.class);
    private final PurchaseReceiptItemRepository receiptItems=mock(PurchaseReceiptItemRepository.class);
    private final PurchaseOrderRepository orders=mock(PurchaseOrderRepository.class);
    private final CommercialData data=mock(CommercialData.class);
    private final CommercialAccess access=mock(CommercialAccess.class);
    private final CommercialStockGateway stock=mock(CommercialStockGateway.class);
    private final DocumentSequenceService sequences=mock(DocumentSequenceService.class);
    private final PurchaseReceiptMapper mapper=new PurchaseReceiptMapper();
    private final PurchaseReceiptService service=new PurchaseReceiptService(receipts,receiptItems,orders,mapper,data,access,stock,sequences);

    @Test void rejectsOverReceiptBeforeInventoryMutation() {
        var order=purchase();var item=purchaseItem(order,21L,10);
        var authenticatedActor = actor();
        when(access.actor()).thenReturn(authenticatedActor);
        when(data.lock(PurchaseOrder.class,11L)).thenReturn(order);
        when(data.purchaseItems(11L)).thenReturn(List.of(item));
        when(data.received(11L)).thenReturn(Map.of(21L,8L));
        assertThrows(BusinessException.class,()->service.receive(11L,new PurchaseReceiptRequest("key",List.of(new PurchaseReceiptItemRequest(21L,3)))));
        verify(stock,never()).receive(anyLong(),anyLong(),anyInt(),anyString(),anyLong());
        verifyNoInteractions(receipts,receiptItems);
    }

    @Test void partialReceiptPostsOnceAndUpdatesState() {
        var order=purchase();var item=purchaseItem(order,21L,10);
        var authenticatedActor = actor();
        when(access.actor()).thenReturn(authenticatedActor);
        when(data.lock(PurchaseOrder.class,11L)).thenReturn(order);
        when(data.purchaseItems(11L)).thenReturn(List.of(item));
        when(data.received(11L)).thenReturn(new HashMap<>());
        when(sequences.next(eq(DocumentType.PURCHASE_RECEIPT),any())).thenReturn("PR-1");
        when(receipts.saveAndFlush(any(PurchaseReceipt.class))).thenAnswer(inv -> {
            PurchaseReceipt r=inv.getArgument(0);r.setId(51L);return r;
        });
        var result=service.receive(11L,new PurchaseReceiptRequest("key",List.of(new PurchaseReceiptItemRequest(21L,4))));
        assertEquals(PurchaseStatus.PARTIALLY_RECEIVED,order.getStatus());
        assertEquals(4,result.items().get(0).quantity());
        verify(stock).receive(3L,21L,4,"PR-1",7L);
    }

    @Test void repeatedReceiptReturnsOriginalWithoutStockMutation() {
        var order=purchase();var ordered=purchaseItem(order,21L,10);
        var receipt=new PurchaseReceipt();receipt.setId(51L);receipt.setPurchaseOrder(order);receipt.setReceivedBy(actor());
        var item=new PurchaseReceiptItem();item.setPurchaseReceipt(receipt);item.setPurchaseOrder(order);
        item.setPurchaseOrderItem(ordered);item.setQuantity(4);
        var authenticatedActor = actor();
        when(access.actor()).thenReturn(authenticatedActor);
        when(data.lock(PurchaseOrder.class,11L)).thenReturn(order);
        when(data.receiptForKey(11L,"key")).thenReturn(Optional.of(receipt));
        when(data.receiptItems(51L)).thenReturn(List.of(item));
        assertEquals(51L,service.receive(11L,new PurchaseReceiptRequest("key",List.of(new PurchaseReceiptItemRequest(21L,4)))).id());
        assertThrows(BusinessException.class,()->service.receive(11L,new PurchaseReceiptRequest("key",List.of(new PurchaseReceiptItemRequest(21L,5)))));
        verifyNoInteractions(stock,receipts,receiptItems);
    }
}
