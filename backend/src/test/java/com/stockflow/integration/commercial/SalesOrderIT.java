package com.stockflow.integration.commercial;

import org.junit.jupiter.api.Test;
import java.util.List;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

class SalesOrderIT extends CommercialITSupport {

    @Test void confirmOnceIssuesOneInvoiceAndPostsStockOnce() throws Exception {
        var issued = issue();
        assertStock(issued.warehouse(), issued.product(), 18);
        assertEquals(2, moves(issued.product())); // original entry plus sale exit
        long again = confirmSale(issued.sale(), employee);
        assertEquals(issued.invoice(), again);
        assertEquals(1, scalar("select count(*) from invoices where sales_order_id=?", issued.sale()));
        assertStock(issued.warehouse(), issued.product(), 18);
        assertEquals(2, moves(issued.product()));
        var order = read(SALES + "/" + issued.sale(), employee);
        money(order, "totalHt", "30.000");
        money(order, "totalTax", "3.000");
        money(order, "totalTtc", "33.000");
        assertFalse(order.path("items").get(0).has("unitCost"));
        send(get(SALES + "/" + issued.sale() + "/management"), manager, null)
                .andExpect(status().isOk()).andExpect(jsonPath("$.financialItems[0].unitCost").value(10))
                .andExpect(jsonPath("$.grossProfit").value(10));
        send(get(SALES + "/" + issued.sale() + "/management"), employee, null)
                .andExpect(status().isForbidden());
    }

    @Test void employeeCannotChangeOtherEmployeesDraft() throws Exception {
        long w = warehouse(), c = customer("Owner"), p = product(category(), "Owner");
        long sale = newSale(employee, c, w, p, 1);
        send(put(SALES + "/" + sale), otherEmployee, saleBody(c, w, List.of(saleLine(p, 2))))
                .andExpect(status().isForbidden());
        send(patch(SALES + "/" + sale + "/confirm"), otherEmployee, null).andExpect(status().isForbidden());
        send(patch(SALES + "/" + sale + "/cancel"), otherEmployee, null).andExpect(status().isForbidden());
        send(patch(SALES + "/" + sale + "/cancel"), employee, null)
                .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("CANCELLED"));
        assertStock(w, p, 0);
    }

    @Test void insufficientSecondProductRollsBackFirstExitAndInvoice() throws Exception {
        setupCompany("Rollback IT");
        long w = warehouse(), c = category(), a = product(c, "First"), b = product(c, "Second");
        long other = warehouse();
        assertTrue(a < b, "Expected ascending product IDs for exercising first successful exit");
        entry(w, a, 6);
        entry(w, b, 1);
        entry(other, b, 50); // global quantity is sufficient, local quantity is not.
        long customer = customer("Rollback");
        long sale = create(SALES, employee, saleBody(customer, w, List.of(saleLine(a, 3), saleLine(b, 2))));
        long aBefore = moves(a), bBefore = moves(b);
        var alertsA = jdbc.queryForList("select id,resolved,resolved_at from notifications where product_id=? order by id", a);
        var alertsB = jdbc.queryForList("select id,resolved,resolved_at from notifications where product_id=? order by id", b);
        send(patch(SALES + "/" + sale + "/confirm"), employee, null).andExpect(status().isConflict());
        assertStock(w, a, 6);
        assertStock(w, b, 1);
        assertEquals(50, local(other, b));
        assertEquals(aBefore, moves(a));
        assertEquals(bBefore, moves(b));
        assertEquals(alertsA, jdbc.queryForList("select id,resolved,resolved_at from notifications where product_id=? order by id", a));
        assertEquals(alertsB, jdbc.queryForList("select id,resolved,resolved_at from notifications where product_id=? order by id", b));
        assertEquals("DRAFT", read(SALES + "/" + sale, employee).path("status").asText());
        assertEquals(0, scalar("select count(*) from invoices where sales_order_id=?", sale));
    }

    @Test void confirmedSaleCannotBeCancelled() throws Exception {
        var issued = issue();
        send(patch(SALES + "/" + issued.sale() + "/cancel"), admin, null).andExpect(status().isConflict());
        assertStock(issued.warehouse(), issued.product(), 18);
    }
}
