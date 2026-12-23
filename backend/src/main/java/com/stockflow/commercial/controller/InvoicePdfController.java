package com.stockflow.commercial.controller;

import com.stockflow.commercial.service.InvoicePdfService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.constraints.Positive;
import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/invoices")
@RequiredArgsConstructor
@Tag(name = "Invoices")
@SecurityRequirement(name = "bearerAuth")
public class InvoicePdfController {
    private final InvoicePdfService service;

    @GetMapping(value = "/{id}/pdf", produces = MediaType.APPLICATION_PDF_VALUE)
    @PreAuthorize(CommercialRoles.ALL)
    @Operation(summary = "Download the issued invoice PDF")
    @ApiResponse(responseCode = "200", description = "Invoice PDF",
        content = @io.swagger.v3.oas.annotations.media.Content(
            mediaType = "application/pdf",
            schema = @io.swagger.v3.oas.annotations.media.Schema(type = "string", format = "binary")))
    public ResponseEntity<byte[]> download(@PathVariable("id") @Positive Long id) {
        byte[] pdf = service.generate(id);
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .contentLength(pdf.length)
                .cacheControl(CacheControl.noStore())
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.attachment().filename("facture-" + id + ".pdf").build().toString())
                .header("X-Content-Type-Options", "nosniff")
                .body(pdf);
    }
}
