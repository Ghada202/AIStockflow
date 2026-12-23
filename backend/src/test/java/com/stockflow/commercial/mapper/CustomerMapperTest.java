package com.stockflow.commercial.mapper;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.stockflow.commercial.dto.CustomerRequest;
import com.stockflow.commercial.entity.Customer;
import org.junit.jupiter.api.Test;
import static com.stockflow.commercial.mapper.MapperFixtures.*;
import static org.junit.jupiter.api.Assertions.*;

class CustomerMapperTest {
    private final CustomerMapper mapper = new CustomerMapper();

    @Test void creationNormalizesFieldsAndInitializesAudit() {
        Customer c = mapper.toEntity(new CustomerRequest(" C-2 ", " Example ", " ", null, "", " Tunis "), NOW);
        assertNull(c.getId());
        assertEquals("C-2", c.getCode());
        assertEquals("Example", c.getName());
        assertNull(c.getTaxNumber());
        assertNull(c.getPhone());
        assertEquals("Tunis", c.getAddress());
        assertTrue(c.getActive());
        assertEquals(NOW, c.getCreatedAt());
        assertEquals(NOW, c.getUpdatedAt());
    }

    @Test void updatePreservesIdActiveAndCreationTime() {
        Customer c = customer();
        c.setActive(false);
        mapper.updateEntity(c, new CustomerRequest("NEW", "New name", null, null, null, null), NOW.plusSeconds(60));
        var result = mapper.toResponse(c);
        assertEquals(2L, result.id());
        assertFalse(result.active());
        assertEquals(NOW, result.createdAt());
        assertEquals(NOW.plusSeconds(60), result.updatedAt());
        assertEquals("New name", result.name());
    }

    @Test void employeeJsonOmitsPrivateContactFields() throws Exception {
        var json = new ObjectMapper().readTree(new ObjectMapper().writeValueAsString(mapper.toEmployeeResponse(customer())));
        assertEquals("C-001", json.get("code").asText());
        for (String field : new String[]{"email", "phone", "taxNumber", "address", "createdAt", "updatedAt"}) {
            assertFalse(json.has(field), field);
        }
    }
}
