package com.stockflow.commercial.service;
import com.stockflow.commercial.enums.DocumentType;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;
import java.time.Instant;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
class DocumentSequenceServiceTest {
    @Test void allocatesInTunisFiscalYearAndFormatsReference() {
        JdbcTemplate jdbc=mock(JdbcTemplate.class);
        when(jdbc.queryForObject(anyString(),eq(Long.class),eq("INVOICE"),eq(2027))).thenReturn(12L);
        String number=new DocumentSequenceService(jdbc).next(DocumentType.INVOICE,Instant.parse("2026-12-31T23:30:00Z"));
        assertEquals("INV-2027-000012",number);
    }
}
