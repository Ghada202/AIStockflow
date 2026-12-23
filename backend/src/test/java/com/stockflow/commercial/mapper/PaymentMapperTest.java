package com.stockflow.commercial.mapper;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.stockflow.commercial.dto.InvoicePaymentRequest;
import com.stockflow.commercial.dto.PurchasePaymentRequest;
import com.stockflow.commercial.enums.PaymentMethod;
import org.junit.jupiter.api.Test;

import static com.stockflow.commercial.mapper.MapperFixtures.*;
import static org.junit.jupiter.api.Assertions.*;

class PaymentMapperTest {
    private final PaymentMapper mapper = new PaymentMapper();

    @Test void invoicePaymentIsEmployeeSafe() throws Exception {
        var payment = mapper.toInvoiceEntity(invoice(),
                new InvoicePaymentRequest("abc", bd("10"), PaymentMethod.CASH, null), actor(), NOW);
        payment.setId(41L);
        var dto = mapper.toEmployeeResponse(payment);
        assertEquals(31L, dto.invoiceId());
        assertNull(payment.getPurchaseOrder());
        assertEquals(bd("10.000"), dto.amount());
        var json = new ObjectMapper().findAndRegisterModules();
        var tree = json.readTree(json.writeValueAsString(dto));
        assertFalse(tree.has("purchaseOrderId"));
        assertFalse(tree.has("requestKey"));
    }

    @Test void supplierPaymentCannotUseEmployeeMapper() {
        var p = mapper.toPurchaseEntity(purchase(),
                new PurchasePaymentRequest("supplier-key", bd("5"), PaymentMethod.BANK_TRANSFER, "REF-1"), actor(), NOW);
        assertEquals(11L, mapper.toResponse(p).purchaseOrderId());
        assertNull(p.getInvoice());
        assertThrows(IllegalArgumentException.class, () -> mapper.toEmployeeResponse(p));
    }

    @Test void rejectsInvalidAmountAndDoubleTarget() {
        assertThrows(IllegalArgumentException.class, () -> mapper.toInvoiceEntity(invoice(),
                new InvoicePaymentRequest("key", bd("0"), PaymentMethod.CASH, null), actor(), NOW));
        var p = mapper.toInvoiceEntity(invoice(),
                new InvoicePaymentRequest("key", bd("1"), PaymentMethod.CASH, null), actor(), NOW);
        p.setPurchaseOrder(purchase());
        assertThrows(IllegalStateException.class, () -> mapper.toResponse(p));
    }
}
