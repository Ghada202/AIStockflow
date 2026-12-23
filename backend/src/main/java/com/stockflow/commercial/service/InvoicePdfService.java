package com.stockflow.commercial.service;

import com.stockflow.commercial.dto.InvoiceResponse;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.validation.annotation.Validated;

@Service
@Validated
@RequiredArgsConstructor
public class InvoicePdfService {
    private final InvoiceService invoices;
    private final InvoicePdfRenderer renderer;

    // Read-only invoice lookup through the existing authenticated service.
    // Rendering happens outside the database transaction.
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','EMPLOYEE')")
    public byte[] generate(@NotNull @Positive Long id) {
        InvoiceResponse invoice = invoices.getById(id);
        return renderer.render(invoice);
    }
}
