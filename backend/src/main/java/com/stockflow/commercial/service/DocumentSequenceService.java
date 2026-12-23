package com.stockflow.commercial.service;

import com.stockflow.commercial.enums.DocumentType;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import java.time.Instant;
import java.time.ZoneId;
import java.util.Locale;

@Service
@RequiredArgsConstructor
public class DocumentSequenceService {
    private final JdbcTemplate jdbc;
    private static final ZoneId TUNIS = ZoneId.of("Africa/Tunis");

    @Transactional(propagation = Propagation.MANDATORY)
    public String next(DocumentType type, Instant at) {
        int year = at.atZone(TUNIS).getYear();
        Long sequence = jdbc.queryForObject("""
                INSERT INTO document_sequences(document_type, fiscal_year, last_number)
                VALUES (?, ?, 1)
                ON CONFLICT (document_type, fiscal_year)
                DO UPDATE SET last_number = document_sequences.last_number + 1
                RETURNING last_number
                """, Long.class, type.name(), year);
        if (sequence == null) throw new IllegalStateException("Sequence allocation failed");
        String prefix = switch(type) {
            case PURCHASE_ORDER -> "PO";
            case PURCHASE_RECEIPT -> "PR";
            case SALES_ORDER -> "SO";
            case INVOICE -> "INV";
        };
        return String.format(Locale.ROOT, "%s-%04d-%06d", prefix, year, sequence);
    }
}
