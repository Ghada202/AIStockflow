package com.stockflow.commercial.mapper;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.stockflow.commercial.dto.PurchaseOrderItemRequest;
import com.stockflow.commercial.enums.PurchaseStatus;
import org.junit.jupiter.api.Test;
import java.util.List;
import java.util.Map;
import static com.stockflow.commercial.mapper.MapperFixtures.*;
import static org.junit.jupiter.api.Assertions.*;

class PurchaseOrderMapperTest {
    private final PurchaseOrderMapper mapper = new PurchaseOrderMapper();

    @Test void computesDiscountAndVatUsingThreeDecimals() {
        var order = purchase();
        var item = purchaseLine(order);
        var dto = mapper.toResponse(order, List.of(item), Map.of(12L, 4L));
        assertEquals(bd("22.995"), dto.totalHt());
        assertEquals(bd("4.369"), dto.totalTax());
        assertEquals(bd("27.364"), dto.totalTtc());
        assertEquals(4L, dto.items().get(0).receivedQuantity());
        assertEquals(6L, dto.items().get(0).remainingQuantity());
        assertEquals(3L, dto.warehouseId());
    }

    @Test void sumsRoundedLinesInsteadOfRecalculatingTaxOnOrderTotal() {
        var order = purchase();
        var first = mapper.toItemEntity(order,
                new PurchaseOrderItemRequest(5L, 1, bd("0.005"), bd("0"), bd("10")), product());
        var secondProduct = product();
        org.mockito.Mockito.when(secondProduct.getId()).thenReturn(6L);
        var second = mapper.toItemEntity(order,
                new PurchaseOrderItemRequest(6L, 1, bd("0.005"), bd("0"), bd("10")), secondProduct);
        var totals = mapper.recalculateTotals(order, List.of(first, second));
        assertEquals(bd("0.010"), totals.totalHt());
        assertEquals(bd("0.002"), totals.totalTax());
        assertEquals(bd("0.012"), totals.totalTtc());
    }

    @Test void rejectsNegativeAndExcessReceiptCounts() {
        var order = purchase();
        var item = purchaseLine(order);
        assertThrows(IllegalStateException.class, () -> mapper.toItemResponse(item, -1));
        assertThrows(IllegalStateException.class, () -> mapper.toItemSummaryResponse(item, 11));
        assertEquals(0L, mapper.toItemSummaryResponse(item, 10).remainingQuantity());
    }

    @Test void employeeJsonHasNoPurchaseFinancialFields() throws Exception {
        var order = purchase();
        var line = purchaseLine(order);
        var response = mapper.toEmployeeResponse(order, List.of(line), Map.of());
        var objectMapper = new ObjectMapper().findAndRegisterModules();
        var json = objectMapper.readTree(objectMapper.writeValueAsString(response));
        for (String field : new String[]{"totalHt", "totalTax", "totalTtc"}) assertFalse(json.has(field), field);
        var item = json.get("items").get(0);
        for (String field : new String[]{"unitPrice", "discountRate", "taxRate", "lineHt", "lineTax", "lineTtc"}) {
            assertFalse(item.has(field), field);
        }
        assertEquals(10, item.get("remainingQuantity").asInt());
    }

    @Test void detectsWrongProductAndDuplicateLines() {
        var order = purchase();
        assertThrows(IllegalArgumentException.class, () -> mapper.toItemEntity(order,
                new PurchaseOrderItemRequest(99L, 1, bd("1"), bd("0"), bd("0")), product()));
        var item = purchaseLine(order);
        assertThrows(IllegalArgumentException.class, () -> mapper.recalculateTotals(order, List.of(item, item)));
    }

    @Test void rejectsForeignItemAndInconsistentTotals() {
        var order = purchase();
        var item = purchaseLine(order);
        var other = purchase();
        other.setId(99L);
        assertThrows(IllegalArgumentException.class, () -> mapper.toEmployeeResponse(other, List.of(item), Map.of()));
        order.setTotalTtc(bd("0"));
        assertThrows(IllegalStateException.class, () -> mapper.toResponse(order, List.of(item), Map.of()));
    }

    @Test void cannotRecalculateConfirmedPurchase() {
        var order = purchase();
        var item = purchaseLine(order);
        order.setStatus(PurchaseStatus.CONFIRMED);
        assertThrows(IllegalStateException.class, () -> mapper.recalculateTotals(order, List.of(item)));
    }
}
