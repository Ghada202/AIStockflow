package com.stockflow.commercial.mapper;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.stockflow.commercial.enums.PaymentStatus;
import com.stockflow.commercial.enums.SalesStatus;
import org.junit.jupiter.api.Test;
import java.util.List;
import static com.stockflow.commercial.mapper.MapperFixtures.*;
import static org.junit.jupiter.api.Assertions.*;

class InvoiceMapperTest {
    private final ObjectMapper json = new ObjectMapper().findAndRegisterModules();
    private final InvoiceMapper mapper = new InvoiceMapper(json);

    @Test void snapshotsRemainStableAfterMasterDataChanges() throws Exception {
        var sale = sale();
        var line = saleLine(sale);
        sale.setStatus(SalesStatus.CONFIRMED);
        line.setUnitCost(bd("6"));
        var company = company();
        var invoice = mapper.toEntity(sale, List.of(line), company, actor(), "INV-1", NOW);
        var item = mapper.toItemEntity(invoice, line);
        sale.getCustomer().setName("Changed");
        company.setLegalName("Changed");
        line.setProductName("Changed");
        var dto = mapper.toResponse(invoice, List.of(item), bd("5.000"));
        assertEquals("Example Customer", json.readTree(dto.customerSnapshot()).get("name").asText());
        assertEquals("Example Company", json.readTree(dto.companySnapshot()).get("legalName").asText());
        assertEquals(1, json.readTree(dto.companySnapshot()).get("schemaVersion").asInt());
        assertEquals("Keyboard", dto.items().get(0).productName());
        assertEquals(bd("16.420"), dto.remainingAmount());
        assertEquals(PaymentStatus.PARTIALLY_PAID, dto.paymentStatus());
        var result = json.readTree(json.writeValueAsString(dto));
        assertFalse(result.get("items").get(0).has("unitCost"));
        assertFalse(result.has("grossProfit"));
    }

    @Test void computesPaymentStatusIncludingZeroTotal() {
        assertEquals(PaymentStatus.UNPAID, mapper.paymentStatus(bd("20"), null));
        assertEquals(PaymentStatus.PARTIALLY_PAID, mapper.paymentStatus(bd("20"), bd("1")));
        assertEquals(PaymentStatus.PAID, mapper.paymentStatus(bd("20"), bd("20.000")));
        assertEquals(PaymentStatus.PAID, mapper.paymentStatus(bd("0"), null));
    }

    @Test void rejectsOverpaymentAndNegativeAmounts() {
        assertThrows(IllegalStateException.class, () -> mapper.paymentStatus(bd("20"), bd("20.001")));
        assertThrows(IllegalArgumentException.class, () -> mapper.paymentStatus(bd("20"), bd("-1")));
    }

    @Test void refusesDraftInvoiceAndInconsistentHeader() {
        var sale = sale();
        var line = saleLine(sale);
        assertThrows(IllegalStateException.class, () -> mapper.toEntity(sale, List.of(line), company(), actor(), "INV-1", NOW));
        sale.setStatus(SalesStatus.CONFIRMED);
        sale.setTotalHt(bd("1"));
        assertThrows(IllegalStateException.class, () -> mapper.toEntity(sale, List.of(line), company(), actor(), "INV-1", NOW));
    }
}
