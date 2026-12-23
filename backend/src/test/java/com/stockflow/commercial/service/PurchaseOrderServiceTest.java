package com.stockflow.commercial.service;
import com.stockflow.commercial.entity.PurchaseOrder;
import com.stockflow.commercial.enums.PurchaseStatus;
import com.stockflow.commercial.mapper.*;
import com.stockflow.commercial.repository.*;
import com.stockflow.exception.BusinessException;
import org.junit.jupiter.api.Test;
import java.math.BigDecimal;
import java.util.Map;
import static com.stockflow.commercial.service.ServiceFixtures.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
class PurchaseOrderServiceTest {
    private final PurchaseOrderRepository orders=mock(PurchaseOrderRepository.class);
    private final CommercialAccess access=mock(CommercialAccess.class);
    private final CommercialData data=mock(CommercialData.class);
    private final PurchaseOrderService service=new PurchaseOrderService(orders,mock(PurchaseOrderItemRepository.class),mock(PurchaseOrderMapper.class),
            mock(PaginationMapper.class),data,access,mock(DocumentSequenceService.class));

    @Test void refusesCancellationAfterPartialReceipt() {
        var order=purchase();order.setStatus(PurchaseStatus.PARTIALLY_RECEIVED);
        when(data.lock(PurchaseOrder.class,11L)).thenReturn(order);
        assertThrows(BusinessException.class,()->service.cancel(11L));
        verify(orders,never()).flush();
    }
    @Test void refusesCancellationAfterPayment() {
        var order=purchase();
        when(data.lock(PurchaseOrder.class,11L)).thenReturn(order);
        when(data.received(11L)).thenReturn(Map.of());
        when(data.purchasePaid(11L)).thenReturn(BigDecimal.ONE);
        assertThrows(BusinessException.class,()->service.cancel(11L));
        assertEquals(PurchaseStatus.CONFIRMED,order.getStatus());
    }
}
