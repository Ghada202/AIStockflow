package com.stockflow.integration.commercial;

import org.junit.jupiter.api.Test;
import java.util.HashMap;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

class CompanySettingsIT extends CommercialITSupport {

    @Test void adminUpsertSingletonAndManagerRead() throws Exception {
        setupCompany("Entreprise A");
        setupCompany("Entreprise B");
        send(get(COMPANY), manager, null)
                .andExpect(status().isOk()).andExpect(jsonPath("$.legalName").value("Entreprise B"))
                .andExpect(jsonPath("$.currency").value("TND"));
        assertEquals(1, scalar("select count(*) from company_settings"));
    }

    @Test void managerAndEmployeeCannotModify() throws Exception {
        setupCompany("Entreprise autorisée");
        send(put(COMPANY), manager, company("Forbidden")).andExpect(status().isForbidden());
        send(put(COMPANY), employee, company("Forbidden")).andExpect(status().isForbidden());
        send(get(COMPANY), employee, null).andExpect(status().isForbidden());
        assertEquals("Entreprise autorisée", read(COMPANY, admin).path("legalName").asText());
    }

    @Test void invalidCurrencyRejected() throws Exception {
        setupCompany("Entreprise TND");
        var invalid = new HashMap<>(company("Invalid"));
        invalid.put("currency", "USD");
        send(put(COMPANY), admin, invalid).andExpect(status().isBadRequest());
        assertEquals("TND", read(COMPANY, admin).path("currency").asText());
    }
}
