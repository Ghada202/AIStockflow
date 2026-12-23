package com.stockflow.commercial.mapper;

import com.stockflow.commercial.dto.CompanySettingsRequest;
import org.junit.jupiter.api.Test;
import static com.stockflow.commercial.mapper.MapperFixtures.*;
import static org.junit.jupiter.api.Assertions.*;

class CompanySettingsMapperTest {
    private final CompanySettingsMapper mapper = new CompanySettingsMapper();

    @Test void createsSingletonWithTnd() {
        var result = mapper.toResponse(company());
        assertEquals(1L, result.id());
        assertEquals("Example Company", result.legalName());
        assertEquals("TND", result.currency());
    }

    @Test void updateDoesNotReplaceSingletonId() {
        var company = company();
        mapper.updateEntity(company, new CompanySettingsRequest(" Updated ", " TAX ", " Tunis ", "", "", "TND"));
        assertEquals(1L, company.getId());
        assertEquals("Updated", company.getLegalName());
        assertNull(company.getEmail());
    }

    @Test void rejectsUnsupportedCurrencyAndId() {
        assertThrows(IllegalArgumentException.class,
                () -> mapper.toEntity(new CompanySettingsRequest("Name", "Tax", "Address", null, null, "EUR")));
        var c = company();
        c.setId(2L);
        assertThrows(IllegalArgumentException.class,
                () -> mapper.updateEntity(c, new CompanySettingsRequest("Name", "Tax", "Address", null, null, "TND")));
    }
}
