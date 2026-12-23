package com.stockflow.commercial.mapper;

import com.stockflow.commercial.dto.PurchaseReceiptItemRequest;
import com.stockflow.commercial.dto.PurchaseReceiptRequest;
import org.junit.jupiter.api.Test;
import java.util.List;
import static com.stockflow.commercial.mapper.MapperFixtures.*;
import static org.junit.jupiter.api.Assertions.*;

class PurchaseReceiptMapperTest {
    private final PurchaseReceiptMapper mapper = new PurchaseReceiptMapper();

    @Test void mapsReceiptWithOriginalProductSnapshotAndWarehouse() {
        var order = purchase();
        var line = purchaseLine(order);
        var request = new PurchaseReceiptItemRequest(12L, 4);
        var receipt = mapper.toEntity(order, new PurchaseReceiptRequest("req-1", List.of(request)), actor(), "PR-1", NOW);
        receipt.setId(15L);
        var received = mapper.toItemEntity(receipt, request, line);
        received.setId(16L);
        var dto = mapper.toEmployeeResponse(receipt, List.of(received));
        assertEquals(11L, dto.purchaseOrderId());
        assertEquals(3L, dto.warehouseId());
        assertEquals("Keyboard", dto.items().get(0).productName());
        assertEquals(4, dto.items().get(0).quantity());
        assertEquals("req-1", receipt.getRequestKey());
    }

    @Test void rejectsItemFromAnotherOrder() {
        var order = purchase();
        var other = purchase();
        other.setId(99L);
        var line = purchaseLine(other);
        var request = new PurchaseReceiptItemRequest(12L, 1);
        var receipt = mapper.toEntity(order, new PurchaseReceiptRequest("req-1", List.of(request)), actor(), "PR-1", NOW);
        assertThrows(IllegalArgumentException.class, () -> mapper.toItemEntity(receipt, request, line));
    }

    @Test void rejectsSingleReceiptAboveOrderedQuantity() {
        var order = purchase();
        var line = purchaseLine(order);
        var request = new PurchaseReceiptItemRequest(12L, 11);
        var receipt = mapper.toEntity(order, new PurchaseReceiptRequest("req-1", List.of(request)), actor(), "PR-1", NOW);
        assertThrows(IllegalArgumentException.class, () -> mapper.toItemEntity(receipt, request, line));
    }
}
