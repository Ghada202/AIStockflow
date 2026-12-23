package com.stockflow.integration.commercial;

import org.junit.jupiter.api.Test;
import java.util.List;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

class PurchaseOrderIT extends CommercialITSupport {

    @Test void multiLinePurchaseTotalsAndConfirmationDoNotChangeStock() throws Exception {
        long w = warehouse(), s = supplier(), c = category(), a = product(c, "A"), b = product(c, "B");
        var request = purchaseBody(s, w, List.of(purchaseLine(a, 3), purchaseLine(b, 2)));
        var created = body(send(post(PURCHASES), manager, request).andExpect(status().isCreated())
                .andExpect(header().exists("Location")).andExpect(jsonPath("$.status").value("DRAFT")));
        long id = created.path("id").asLong();
        money(created, "totalHt", "50.000");
        money(created, "totalTax", "5.000");
        money(created, "totalTtc", "55.000");
        confirmPurchase(id);
        assertStock(w, a, 0);
        assertStock(w, b, 0);
        assertEquals(0, moves(a));
        assertEquals(0, moves(b));
        send(put(PURCHASES + "/" + id), manager, request).andExpect(status().isConflict());
    }

    @Test void employeeSafePurchaseAndPermissions() throws Exception {
        long w = warehouse(), p = product(category(), "Purchase");
        var purchase = newPurchase(w, p, 5);
        long id = purchase.path("id").asLong();
        send(get(PURCHASES + "/" + id + "/summary"), employee, null)
                .andExpect(status().isOk()).andExpect(jsonPath("$.items[0].quantity").value(5))
                .andExpect(jsonPath("$.totalTtc").doesNotHaveJsonPath())
                .andExpect(jsonPath("$.items[0].unitPrice").doesNotHaveJsonPath());
        send(get(PURCHASES + "/" + id), employee, null).andExpect(status().isForbidden());
        send(patch(PURCHASES + "/" + id + "/confirm"), employee, null).andExpect(status().isForbidden());
        send(get(PURCHASES + "/summaries").param("warehouseId", String.valueOf(w)), employee, null)
                .andExpect(status().isOk()).andExpect(jsonPath("$.totalElements").value(1));
    }

    @Test void cancelUnreceivedPurchaseAndRejectDuplicateProducts() throws Exception {
        long w = warehouse(), p = product(category(), "Cancelled");
        var purchase = newPurchase(w, p, 4);
        long id = purchase.path("id").asLong();
        send(patch(PURCHASES + "/" + id + "/cancel"), admin, null)
                .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("CANCELLED"));
        send(patch(PURCHASES + "/" + id + "/confirm"), manager, null).andExpect(status().isConflict());
        send(post(PURCHASES), manager, purchaseBody(supplier(), w,
                List.of(purchaseLine(p, 1), purchaseLine(p, 2)))).andExpect(status().isConflict());
        assertStock(w, p, 0);
    }
}
