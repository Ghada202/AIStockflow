package com.stockflow.commercial.service;
import com.stockflow.service.WarehouseStockService;
import com.stockflow.exception.BusinessException;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
class CommercialStockGatewayTest {
    @Test void disabledDoesNotChangeStock() {
        var v5=mock(WarehouseStockService.class);
        var gateway=new CommercialStockGateway(v5,false);
        assertThrows(BusinessException.class,()->gateway.sell(3L,5L,2,"SO-1",7L));
        verifyNoInteractions(v5);
    }
    @Test void delegatesBothMovementsToV5() {
        var v5=mock(WarehouseStockService.class);
        var gateway=new CommercialStockGateway(v5,true);
        gateway.receive(3L,5L,4,"PR-1",7L);
        gateway.sell(3L,5L,2,"SO-1",7L);
        verify(v5).entry(3L,5L,4,"Purchase receipt PR-1",7L);
        verify(v5).exit(3L,5L,2,"Sales order SO-1",7L);
    }
}
