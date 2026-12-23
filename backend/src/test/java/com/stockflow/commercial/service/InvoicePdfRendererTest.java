package com.stockflow.commercial.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.stockflow.commercial.dto.InvoiceItemResponse;
import com.stockflow.commercial.dto.InvoiceResponse;
import com.stockflow.commercial.enums.PaymentStatus;
import com.stockflow.exception.BusinessException;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.text.PDFTextStripper;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class InvoicePdfRendererTest {
    private final InvoicePdfRenderer renderer = new InvoicePdfRenderer(new ObjectMapper());

    private InvoiceResponse invoice(int count, String customer) throws Exception {
        ObjectMapper json = new ObjectMapper();
        String company = json.writeValueAsString(new com.stockflow.commercial.mapper.InvoiceMapper.CompanySnapshot(
                1, "Société Démo", "MF-TEST", "Rue de Tunis", "demo@example.test", "00000000", "TND"));
        String snapshot = json.writeValueAsString(new com.stockflow.commercial.mapper.InvoiceMapper.CustomerSnapshot(
                1, "CLI-TEST", customer, "MF-CLIENT", "Tunis"));
        List<InvoiceItemResponse> lines = new ArrayList<>();
        for (int i = 1; i <= count; i++) lines.add(new InvoiceItemResponse((long)i,
                "Produit été " + i, "SKU-" + i, 2, new BigDecimal("10.000"),
                BigDecimal.ZERO, new BigDecimal("10"), new BigDecimal("20.000"),
                new BigDecimal("2.000"), new BigDecimal("22.000")));
        BigDecimal n = BigDecimal.valueOf(count);
        return new InvoiceResponse(1L, "FAC-TEST-0001", 2L, 3L,
                Instant.parse("2026-01-10T10:00:00Z"), snapshot, company, "TND",
                new BigDecimal("20.000").multiply(n), new BigDecimal("2.000").multiply(n),
                new BigDecimal("22.000").multiply(n), BigDecimal.ZERO,
                new BigDecimal("22.000").multiply(n), PaymentStatus.UNPAID, lines);
    }

    @Test void createsValidPdfWithSnapshotAndExactAmounts() throws Exception {
        byte[] bytes = renderer.render(invoice(1, "Client Démo"));
        assertTrue(bytes.length > 1000);
        try (var pdf = Loader.loadPDF(bytes)) {
            assertEquals(1, pdf.getNumberOfPages());
            String text = new PDFTextStripper().getText(pdf);
            for (String expected : List.of("FAC-TEST-0001", "Société Démo", "Client Démo",
                    "Produit été 1", "20.000", "2.000", "22.000", "TND", "Non payée")) {
                assertTrue(text.contains(expected), expected);
            }
            assertFalse(text.contains("unitCost"));
            assertFalse(text.contains("grossProfit"));
        }
    }

    @Test void multiplePagesRepeatHeadersAndKeepLastLine() throws Exception {
        byte[] bytes = renderer.render(invoice(75, "Client Démo"));
        try (var pdf = Loader.loadPDF(bytes)) {
            assertTrue(pdf.getNumberOfPages() > 1);
            String text = new PDFTextStripper().getText(pdf);
            assertTrue(text.contains("SKU-75"));
            assertTrue(text.contains("1650.000"));
            assertTrue(text.contains("Page 2"));
        }
    }

    @Test void failsClearlyInsteadOfCorruptingRightToLeftName() throws Exception {
        InvoiceResponse dto = invoice(1, "شركة اختبار");
        assertThrows(BusinessException.class, () -> renderer.render(dto));
    }
}
