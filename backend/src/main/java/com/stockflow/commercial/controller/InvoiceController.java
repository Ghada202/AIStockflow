package com.stockflow.commercial.controller;

import com.stockflow.commercial.dto.*;
import com.stockflow.commercial.service.InvoiceService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.constraints.*;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/invoices")
@RequiredArgsConstructor
@Tag(name = "Invoices", description = "Read-only issued invoices, historical snapshots and payment balances")
@SecurityRequirement(name = "bearerAuth")
@ApiResponses({
        @ApiResponse(responseCode = "400", description = "Invalid request"),
        @ApiResponse(responseCode = "401", description = "Authentication required"),
        @ApiResponse(responseCode = "403", description = "Insufficient permissions"),
        @ApiResponse(responseCode = "404", description = "Resource not found"),
        @ApiResponse(responseCode = "409", description = "Business or data conflict")
})
public class InvoiceController {
    private final InvoiceService service;

    @GetMapping
    @PreAuthorize(CommercialRoles.ALL)
    @Operation(summary = "Search issued invoices")
    @ApiResponse(responseCode = "200", description = "Request successful")
    public PageResponse<InvoiceResponse> search(
            @RequestParam(name = "keyword", required = false) @Size(max = 100) String keyword,
            @RequestParam(name = "warehouseId", required = false) @Positive Long warehouseId,
            @RequestParam(name = "customerId", required = false) @Positive Long customerId,
            @RequestParam(name = "page", defaultValue = "0") @Min(0) int page,
            @RequestParam(name = "size", defaultValue = "20") @Min(1) @Max(100) int size) {
        return service.search(new InvoiceSearchRequest(keyword, warehouseId, customerId), new PageRequest(page, size));
    }

    @GetMapping("/{id}")
    @PreAuthorize(CommercialRoles.ALL)
    @Operation(summary = "Get issued invoice with frozen customer and company data")
    @ApiResponse(responseCode = "200", description = "Request successful")
    public InvoiceResponse getById(@PathVariable("id") @Positive Long id) {
        return service.getById(id);
    }

    @GetMapping("/sale/{saleId}")
    @PreAuthorize(CommercialRoles.ALL)
    @Operation(summary = "Get the invoice issued for a sale")
    @ApiResponse(responseCode = "200", description = "Request successful")
    public InvoiceResponse getBySale(@PathVariable("saleId") @Positive Long saleId) {
        return service.getBySale(saleId);
    }
    // No generic POST/PUT/DELETE: issuance is internal to confirmed sales.
}
