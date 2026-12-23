package com.stockflow.integration.commercial;

import org.junit.jupiter.api.Test;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

class PaymentIT extends CommercialITSupport {

    @Test void partialPaymentReplayAndFinalPayment() throws Exception {
        var issued = issue();
        String path = INVOICES + "/" + issued.invoice() + "/payments";
        String key = code();
        var first = body(send(post(path), employee, payment(key, "10.000")).andExpect(status().isOk()));
        var replay = body(send(post(path), employee, payment(key, "10.000")).andExpect(status().isOk()));
        assertEquals(first.path("id"), replay.path("id"));
        assertEquals(1, scalar("select count(*) from payments where invoice_id=?", issued.invoice()));
        var partial = read(INVOICES + "/" + issued.invoice(), manager);
        money(partial, "paidAmount", "10.000");
        money(partial, "remainingAmount", "23.000");
        assertEquals("PARTIALLY_PAID", partial.path("paymentStatus").asText());
        send(post(path), employee, payment(key, "11.000")).andExpect(status().isConflict());
        send(post(path), employee, payment(code(), "23.001")).andExpect(status().isConflict());
        send(post(path), manager, payment(code(), "23.000")).andExpect(status().isOk());
        var paid = read(INVOICES + "/" + issued.invoice(), employee);
        assertEquals("PAID", paid.path("paymentStatus").asText());
        money(paid, "remainingAmount", "0.000");
        money(paid, "paidAmount", "33.000");
        assertEquals(2, scalar("select count(*) from payments where invoice_id=?", issued.invoice()));
        send(post(path), employee, payment(code(), "1.000")).andExpect(status().isConflict());
    }

    @Test void supplierPaymentReservedForManagement() throws Exception {
        long w = warehouse(), product = product(category(), "Supplier payment");
        long order = newPurchase(w, product, 5).path("id").asLong();
        String path = PURCHASES + "/" + order + "/payments";
        send(post(path), manager, payment(code(), "5.000")).andExpect(status().isConflict());
        confirmPurchase(order);
        send(post(path), employee, payment(code(), "5.000")).andExpect(status().isForbidden());
        var paid = body(send(post(path), manager, payment(code(), "5.000")).andExpect(status().isOk()));
        long id = paid.path("id").asLong();
        send(get("/api/payments/" + id), employee, null).andExpect(status().isForbidden());
        send(get("/api/payments/" + id + "/invoice"), employee, null).andExpect(status().isForbidden());
        send(get(path), employee, null).andExpect(status().isForbidden());
        send(get(path), admin, null).andExpect(status().isOk()).andExpect(jsonPath("$[0].id").value(id));
        send(patch(PURCHASES + "/" + order + "/cancel"), manager, null).andExpect(status().isConflict());
        assertStock(w, product, 0);
    }

    @Test void concurrentIdenticalRequestIsIdempotent() throws Exception {
        var issued = issue();
        String path = INVOICES + "/" + issued.invoice() + "/payments";
        var req = payment(code(), "10.000");
        var pool = Executors.newFixedThreadPool(2);
        try {
            var start = new java.util.concurrent.CountDownLatch(1);
            var first = pool.submit(() -> {
                start.await();
                return body(send(post(path), employee, req).andExpect(status().isOk())).path("id").asLong();
            });
            var second = pool.submit(() -> {
                start.await();
                return body(send(post(path), employee, req).andExpect(status().isOk())).path("id").asLong();
            });
            start.countDown();
            assertEquals(first.get(30, TimeUnit.SECONDS), second.get(30, TimeUnit.SECONDS));
        } finally {
            pool.shutdownNow();
        }
        assertEquals(1, scalar("select count(*) from payments where invoice_id=?", issued.invoice()));
        money(read(INVOICES + "/" + issued.invoice(), employee), "paidAmount", "10.000");
    }
}
