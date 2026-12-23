package com.stockflow.commercial.mapper;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.stockflow.commercial.enums.SalesStatus;
import org.junit.jupiter.api.Test;
import java.util.List;
import static com.stockflow.commercial.mapper.MapperFixtures.*;
import static org.junit.jupiter.api.Assertions.*;

class SalesOrderMapperTest {
    private final SalesOrderMapper mapper = new SalesOrderMapper();

    @Test void serverPricesCalculateTotalsWithoutDraftCost() {
        var sale = sale();
        var line = saleLine(sale);
        var dto = mapper.toEmployeeResponse(sale, List.of(line), null);
        assertEquals(bd("18.000"), dto.totalHt());
        assertEquals(bd("3.420"), dto.totalTax());
        assertEquals(bd("21.420"), dto.totalTtc());
        assertNull(line.getUnitCost());
        assertNull(dto.invoiceId());
        assertEquals(3L, dto.warehouseId());
    }

    @Test void confirmedMarginExcludesVatAndAllowsLoss() {
        var sale = sale();
        var line = saleLine(sale);
        sale.setStatus(SalesStatus.CONFIRMED);
        line.setUnitCost(bd("6.000"));
        assertEquals(bd("6.000"), mapper.toManagementResponse(sale, List.of(line), null).grossProfit());
        line.setUnitCost(bd("12.000"));
        assertEquals(bd("-6.000"), mapper.toManagementResponse(sale, List.of(line), null).grossProfit());
    }

    @Test void missingCostOrDraftProfitIsUnknown() {
        var sale = sale();
        var line = saleLine(sale);
        line.setUnitCost(bd("6.000"));
        assertNull(mapper.toManagementResponse(sale, List.of(line), null).grossProfit());
        sale.setStatus(SalesStatus.CONFIRMED);
        line.setUnitCost(null);
        assertNull(mapper.toManagementResponse(sale, List.of(line), null).grossProfit());
    }

    @Test void employeeJsonNeverIncludesCostOrProfit() throws Exception {
        var sale = sale();
        var line = saleLine(sale);
        sale.setStatus(SalesStatus.CONFIRMED);
        line.setUnitCost(bd("6.000"));
        var objectMapper = new ObjectMapper().findAndRegisterModules();
        var json = objectMapper.readTree(objectMapper.writeValueAsString(mapper.toEmployeeResponse(sale, List.of(line), null)));
        assertFalse(json.has("grossProfit"));
        assertFalse(json.has("financialItems"));
        assertFalse(json.get("items").get(0).has("unitCost"));
        assertFalse(json.get("items").get(0).has("grossProfit"));
        assertEquals(10, json.get("items").get(0).get("unitPrice").asInt());
    }

    @Test void rejectsForeignInvoice() {
        var sale = sale();
        var line = saleLine(sale);
        var invoice = invoice();
        invoice.getSalesOrder().setId(98L);
        assertThrows(IllegalArgumentException.class, () -> mapper.toResponse(sale, List.of(line), invoice));
    }
}
