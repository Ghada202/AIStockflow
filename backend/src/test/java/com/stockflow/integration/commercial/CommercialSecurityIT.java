package com.stockflow.integration.commercial;

import org.junit.jupiter.api.Test;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

class CommercialSecurityIT extends CommercialITSupport {

    @Test void allCommercialRootsRejectAnonymousAndInvalidTokens() throws Exception {
        for (String path : new String[]{CUSTOMERS, COMPANY, PURCHASES, SALES, INVOICES,
                "/api/purchase-receipts/1", "/api/payments/1", "/api/invoices/1/pdf"}) {
            send(get(path), null, null).andExpect(status().isUnauthorized());
            send(get(path), "Bearer invalid-token", null).andExpect(status().isUnauthorized());
        }
    }

    @Test void employeeManagementRoutesForbiddenBeforeLookup() throws Exception {
        for (String path : new String[]{CUSTOMERS, COMPANY, PURCHASES,
                SALES + "/management", SALES + "/1/management", "/api/payments/1",
                PURCHASES + "/1/payments"}) {
            send(get(path), employee, null).andExpect(status().isForbidden());
        }
        send(get(CUSTOMERS + "/summaries"), employee, null).andExpect(status().isOk());
        send(get(PURCHASES + "/summaries"), employee, null).andExpect(status().isOk());
        send(get(SALES), employee, null).andExpect(status().isOk());
        send(get(INVOICES), employee, null).andExpect(status().isOk());
    }

    @Test void v5RoutesRemainAccessibleForTheirAuthorizedRoles() throws Exception {
        send(get("/api/dashboard/employee"), employee, null).andExpect(status().isOk());
        send(get("/api/dashboard/financial"), employee, null).andExpect(status().isForbidden());
        send(get("/api/warehouses/active/summary"), employee, null).andExpect(status().isOk());
        send(get("/api/transfers"), manager, null).andExpect(status().isOk());
        send(get("/api/transfers"), employee, null).andExpect(status().isForbidden());
    }

    @Test void unsupportedCommercialWritesAreDenied() throws Exception {
        send(delete(INVOICES + "/1"), admin, null).andExpect(status().isForbidden());
        send(post(INVOICES), admin, java.util.Map.of()).andExpect(status().isForbidden());
        send(delete(CUSTOMERS + "/1"), manager, null).andExpect(status().isForbidden());
    }
}
