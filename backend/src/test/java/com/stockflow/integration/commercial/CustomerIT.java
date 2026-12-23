package com.stockflow.integration.commercial;

import org.junit.jupiter.api.Test;
import java.util.Map;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

class CustomerIT extends CommercialITSupport {

    @Test void lifecycleAndSearch() throws Exception {
        String code = code();
        long id = create(CUSTOMERS, manager, customerBody(code, "Client initial"));
        send(put(CUSTOMERS + "/" + id), admin, customerBody(code, "Client modifié"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.name").value("Client modifié"));
        send(get(CUSTOMERS).param("keyword", code).param("page", "0").param("size", "1"), manager, null)
                .andExpect(status().isOk()).andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].id").value(id));
        send(patch(CUSTOMERS + "/" + id + "/archive"), manager, null)
                .andExpect(status().isOk()).andExpect(jsonPath("$.active").value(false));
        send(get(CUSTOMERS + "/summaries").param("keyword", code), employee, null)
                .andExpect(status().isOk()).andExpect(jsonPath("$.totalElements").value(0));
        send(patch(CUSTOMERS + "/" + id + "/restore"), admin, null)
                .andExpect(status().isOk()).andExpect(jsonPath("$.active").value(true));
        assertEquals(1, scalar("select count(*) from customers where id=? and active", id));
    }

    @Test void employeeSeesOnlySafeSummary() throws Exception {
        long id = customer("Employé lecture");
        send(get(CUSTOMERS + "/" + id + "/summary"), employee, null)
                .andExpect(status().isOk()).andExpect(jsonPath("$.id").value(id))
                .andExpect(jsonPath("$.taxNumber").doesNotHaveJsonPath())
                .andExpect(jsonPath("$.email").doesNotHaveJsonPath())
                .andExpect(jsonPath("$.phone").doesNotHaveJsonPath())
                .andExpect(jsonPath("$.address").doesNotHaveJsonPath());
        send(get(CUSTOMERS + "/" + id), employee, null).andExpect(status().isForbidden());
        send(post(CUSTOMERS), employee, customerBody(code(), "Forbidden")).andExpect(status().isForbidden());
    }

    @Test void rejectsDuplicateAndInvalidBody() throws Exception {
        String code = code();
        create(CUSTOMERS, admin, customerBody(code, "Unique"));
        send(post(CUSTOMERS), manager, customerBody(code.toLowerCase(java.util.Locale.ROOT), "Duplicate"))
                .andExpect(status().isConflict());
        send(post(CUSTOMERS), admin, Map.of("code", "", "name", ""))
                .andExpect(status().isBadRequest());
        send(get(CUSTOMERS).param("size", "101"), manager, null).andExpect(status().isBadRequest());
        assertEquals(1, scalar("select count(*) from customers where code=?", code));
    }
}
