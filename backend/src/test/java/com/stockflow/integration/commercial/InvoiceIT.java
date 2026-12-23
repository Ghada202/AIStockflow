package com.stockflow.integration.commercial;

import org.apache.pdfbox.Loader;
import org.apache.pdfbox.text.PDFTextStripper;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;
import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

class InvoiceIT extends CommercialITSupport {

    @Test void invoiceMatchesSaleAndIsSearchable() throws Exception {
        var issued = issue();
        var invoice = read(INVOICES + "/" + issued.invoice(), employee);
        assertEquals(issued.sale(), invoice.path("salesOrderId").asLong());
        money(invoice, "totalHt", "30.000");
        money(invoice, "totalTax", "3.000");
        money(invoice, "totalTtc", "33.000");
        money(invoice, "remainingAmount", "33.000");
        assertEquals("TND", invoice.path("currency").asText());
        assertEquals("UNPAID", invoice.path("paymentStatus").asText());
        assertEquals(invoice, read(INVOICES + "/sale/" + issued.sale(), manager));
        send(get(INVOICES).param("keyword", invoice.path("invoiceNumber").asText())
                .param("warehouseId", String.valueOf(issued.warehouse())), admin, null)
                .andExpect(status().isOk()).andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].id").value(issued.invoice()));
    }

    @Test void historicSnapshotsRemainFrozenAndPdfContainsThem() throws Exception {
        var issued = issue();
        var before = read(INVOICES + "/" + issued.invoice(), admin);
        var client = read(CUSTOMERS + "/" + issued.customer(), admin);
        setupCompany("Nouvelle entreprise");
        send(put(CUSTOMERS + "/" + issued.customer()), admin,
                customerBody(client.path("code").asText(), "Nouveau client")).andExpect(status().isOk());
        // Change only the product master data in the isolated DB to test snapshot invariance.
        jdbc.update("update products set name=?, selling_price=? where id=?", "Nouveau produit", 99, issued.product());
        var after = read(INVOICES + "/" + issued.invoice(), employee);
        assertEquals(before.path("customerSnapshot"), after.path("customerSnapshot"));
        assertEquals(before.path("companySnapshot"), after.path("companySnapshot"));
        assertEquals(before.path("items"), after.path("items"));
        money(after, "totalTtc", "33.000");

        byte[] bytes = send(get(INVOICES + "/" + issued.invoice() + "/pdf")
                        .accept("application/pdf"), employee, null)
                .andExpect(status().isOk())
                .andExpect(content().contentType("application/pdf"))
                .andExpect(header().string("Content-Disposition", containsString("facture-" + issued.invoice() + ".pdf")))
                .andExpect(header().string("Cache-Control", containsString("no-store")))
                .andReturn().getResponse().getContentAsByteArray();
        try (var pdf = Loader.loadPDF(bytes)) {
            String text = new PDFTextStripper().getText(pdf);
            assertTrue(text.contains(before.path("invoiceNumber").asText()));
            assertTrue(text.contains("Société Historique"));
            assertTrue(text.contains("Client Historique"));
            assertTrue(text.contains("Produit été historique"));
            assertTrue(text.contains("33.000"));
            assertFalse(text.contains("Nouveau produit"));
            assertFalse(text.contains("Nouvelle entreprise"));
            assertFalse(text.contains("Nouveau client"));
            assertFalse(text.contains("grossProfit"));
            assertFalse(text.contains("unitCost"));
        }
        assertEquals(1, scalar("select count(*) from invoices where sales_order_id=?", issued.sale()));
    }

    @Test void pdfRequiresRealJwtAndMissingInvoiceReturns404() throws Exception {
        var issued = issue();
        String path = INVOICES + "/" + issued.invoice() + "/pdf";
        for (String token : new String[]{admin, manager, employee})
            send(get(path), token, null).andExpect(status().isOk())
                    .andExpect(content().contentType("application/pdf"));
        send(get(path), null, null).andExpect(status().isUnauthorized());
        send(get(path), "Bearer invalid-token", null).andExpect(status().isUnauthorized());
        send(get(INVOICES + "/" + Long.MAX_VALUE + "/pdf").accept("application/pdf"), admin, null)
                .andExpect(status().isNotFound());
    }
}
