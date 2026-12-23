package com.stockflow.integration.commercial;

import org.junit.jupiter.api.Test;
import java.util.List;
import java.util.Map;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

class PurchaseReceiptIT extends CommercialITSupport {

    @Test void partialThenCompleteReceiptAndReplayOnlyOnce() throws Exception {
        long w = warehouse(), p = product(category(), "Received");
        var purchase = newPurchase(w, p, 10);
        long id = purchase.path("id").asLong(), line = purchase.path("items").get(0).path("id").asLong();
        confirmPurchase(id);
        String path = PURCHASES + "/" + id + "/receipts";
        String key = code();
        var req = receiptBody(key, line, 4);
        var first = body(send(post(path), employee, req).andExpect(status().isOk()));
        assertStock(w, p, 4);
        assertEquals("PARTIALLY_RECEIVED", read(PURCHASES + "/" + id, manager).path("status").asText());
        var replay = body(send(post(path), employee, req).andExpect(status().isOk()));
        assertEquals(first.path("id"), replay.path("id"));
        assertStock(w, p, 4);
        assertEquals(1, moves(p));
        send(post(path), employee, receiptBody(key, line, 5)).andExpect(status().isConflict());
        send(post(path), employee, receiptBody(code(), line, 7)).andExpect(status().isConflict());
        assertStock(w, p, 4);
        send(post(path), employee, receiptBody(code(), line, 6)).andExpect(status().isOk());
        assertStock(w, p, 10);
        assertEquals(2, moves(p));
        assertEquals("RECEIVED", read(PURCHASES + "/" + id, manager).path("status").asText());
        assertEquals(2, scalar("select count(*) from purchase_receipts where purchase_order_id=?", id));
        send(get("/api/purchase-receipts/" + first.path("id").asLong()), employee, null)
                .andExpect(status().isOk()).andExpect(jsonPath("$.items[0].quantity").value(4))
                .andExpect(jsonPath("$.items[0].unitPrice").doesNotHaveJsonPath());
        send(patch(PURCHASES + "/" + id + "/cancel"), manager, null).andExpect(status().isConflict());
    }

    @Test void invalidSecondLinePreventsAllReceiptStockChanges() throws Exception {
        long w = warehouse(), c = category(), a = product(c, "First"), b = product(c, "Second");
        var order = body(send(post(PURCHASES), manager,
                purchaseBody(supplier(), w, List.of(purchaseLine(a, 5), purchaseLine(b, 5))))
                .andExpect(status().isCreated()));
        long id = order.path("id").asLong();
        long first = order.path("items").get(0).path("id").asLong();
        long second = order.path("items").get(1).path("id").asLong();
        confirmPurchase(id);
        send(post(PURCHASES + "/" + id + "/receipts"), employee, Map.of("requestKey", code(), "items",
                List.of(Map.of("purchaseOrderItemId", first, "quantity", 3),
                        Map.of("purchaseOrderItemId", second, "quantity", 6))))
                .andExpect(status().isConflict());
        assertStock(w, a, 0);
        assertStock(w, b, 0);
        assertEquals(0, moves(a));
        assertEquals(0, scalar("select count(*) from purchase_receipts where purchase_order_id=?", id));
    }

    @Test void databaseFailureOnSecondReceiptMovementRollsBackEntireReceipt() throws Exception {
        long w = warehouse(), c = category(), a = product(c, "First actual entry"), b = product(c, "Failing entry");
        assertTrue(a < b);
        var order = body(send(post(PURCHASES), manager,
                purchaseBody(supplier(), w, List.of(purchaseLine(a, 5), purchaseLine(b, 5))))
                .andExpect(status().isCreated()));
        long id = order.path("id").asLong();
        long lineA = order.path("items").get(0).path("id").asLong();
        long lineB = order.path("items").get(1).path("id").asLong();
        confirmPurchase(id);
        var beforeA = jdbc.queryForList("select id,resolved,resolved_at from notifications where product_id=? order by id", a);
        var beforeB = jdbc.queryForList("select id,resolved,resolved_at from notifications where product_id=? order by id", b);
        // Deliberate database fault in the disposable test container only.
        // It rejects the second product's movement after the first entry was attempted.
        assertEquals("stockflow_commercial_it", jdbc.queryForObject("select current_database()", String.class));
        String constraint = "it_receipt_failure_" + b;
        jdbc.execute("alter table stock_movements add constraint " + constraint + " check (product_id <> " + b + ") not valid");
        try {
            send(post(PURCHASES + "/" + id + "/receipts"), employee, Map.of("requestKey", code(), "items",
                    List.of(Map.of("purchaseOrderItemId", lineA, "quantity", 2),
                            Map.of("purchaseOrderItemId", lineB, "quantity", 2))))
                    .andExpect(status().isConflict());
        } finally {
            jdbc.execute("alter table stock_movements drop constraint " + constraint);
        }
        assertStock(w, a, 0);
        assertStock(w, b, 0);
        assertEquals(0, moves(a));
        assertEquals(0, moves(b));
        assertEquals(0, scalar("select count(*) from purchase_receipts where purchase_order_id=?", id));
        assertEquals(0, scalar("select count(*) from purchase_receipt_items where purchase_order_id=?", id));
        assertEquals(beforeA, jdbc.queryForList("select id,resolved,resolved_at from notifications where product_id=? order by id", a));
        assertEquals(beforeB, jdbc.queryForList("select id,resolved,resolved_at from notifications where product_id=? order by id", b));
        assertEquals("CONFIRMED", read(PURCHASES + "/" + id, manager).path("status").asText());
    }

    @Test void receiptRequiresConfirmedPurchase() throws Exception {
        long w = warehouse(), p = product(category(), "Not confirmed");
        var purchase = newPurchase(w, p, 5);
        long id = purchase.path("id").asLong(), line = purchase.path("items").get(0).path("id").asLong();
        send(post(PURCHASES + "/" + id + "/receipts"), employee, receiptBody(code(), line, 1))
                .andExpect(status().isConflict());
        assertStock(w, p, 0);
    }
}
