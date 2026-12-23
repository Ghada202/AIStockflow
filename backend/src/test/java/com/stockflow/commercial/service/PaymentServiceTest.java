package com.stockflow.commercial.service;

import com.stockflow.commercial.dto.InvoicePaymentRequest;
import com.stockflow.commercial.entity.*;
import com.stockflow.commercial.enums.PaymentMethod;
import com.stockflow.commercial.mapper.PaymentMapper;
import com.stockflow.commercial.repository.PaymentRepository;
import com.stockflow.exception.BusinessException;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;
import java.math.BigDecimal;
import java.util.Optional;
import static com.stockflow.commercial.service.ServiceFixtures.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class PaymentServiceTest {
    private final PaymentRepository repository=mock(PaymentRepository.class);
    private final CommercialData data=mock(CommercialData.class);
    private final CommercialAccess access=mock(CommercialAccess.class);
    private final PaymentService service=new PaymentService(repository,new PaymentMapper(),data,access,mock(JdbcTemplate.class));

    private Invoice setup() {
        Invoice i=new Invoice();i.setId(10L);i.setTotalTtc(new BigDecimal("100.000"));
        var authenticatedActor = actor();
        when(access.actor()).thenReturn(authenticatedActor);
        when(data.lock(Invoice.class,10L)).thenReturn(i);
        return i;
    }

    @Test void rejectsOverpaymentBeforeSave() {
        setup();when(data.invoicePaid(10L)).thenReturn(new BigDecimal("90"));
        assertThrows(BusinessException.class,()->service.payInvoice(10L,new InvoicePaymentRequest("key",new BigDecimal("10.001"),PaymentMethod.CASH,null)));
        verifyNoInteractions(repository);
    }
    @Test void acceptsExactBalance() {
        setup();when(data.invoicePaid(10L)).thenReturn(new BigDecimal("90"));
        when(repository.saveAndFlush(any(Payment.class))).thenAnswer(inv -> inv.getArgument(0));
        var response=service.payInvoice(10L,new InvoicePaymentRequest("key",new BigDecimal("10"),PaymentMethod.CASH,null));
        assertEquals(new BigDecimal("10.000"),response.amount());
    }
    @Test void sameKeySamePayloadReturnsExistingAndConflictingPayloadFails() {
        Invoice invoice=setup();Payment p=new Payment();
        p.setId(31L);p.setInvoice(invoice);p.setRecordedBy(actor());p.setAmount(new BigDecimal("10.000"));p.setMethod(PaymentMethod.CASH);
        when(data.paymentForKey("key")).thenReturn(Optional.of(p));
        assertEquals(31L,service.payInvoice(10L,new InvoicePaymentRequest("key",new BigDecimal("10"),PaymentMethod.CASH,null)).id());
        assertThrows(BusinessException.class,()->service.payInvoice(10L,new InvoicePaymentRequest("key",new BigDecimal("11"),PaymentMethod.CASH,null)));
        verifyNoInteractions(repository);
    }
}
