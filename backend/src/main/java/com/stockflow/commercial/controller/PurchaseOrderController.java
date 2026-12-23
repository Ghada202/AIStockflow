package com.stockflow.commercial.controller;

import com.stockflow.commercial.dto.*;
import com.stockflow.commercial.enums.PurchaseStatus;
import com.stockflow.commercial.service.PurchaseOrderService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.net.URI;

@RestController
@RequestMapping("/api/purchase-orders")
@RequiredArgsConstructor
@Tag(name = "Purchase orders", description = "Multi-product purchasing, approval and employee-safe receipt preparation")
@SecurityRequirement(name = "bearerAuth")
@ApiResponses({
        @ApiResponse(responseCode = "400", description = "Invalid request"),
        @ApiResponse(responseCode = "401", description = "Authentication required"),
        @ApiResponse(responseCode = "403", description = "Insufficient permissions"),
        @ApiResponse(responseCode = "404", description = "Resource not found"),
        @ApiResponse(responseCode = "409", description = "Business or data conflict")
})
public class PurchaseOrderController {
    private final PurchaseOrderService service;

    @PostMapping
    @PreAuthorize(CommercialRoles.MANAGEMENT)
    @Operation(summary = "Create draft purchase order", description = "Does not modify stock.")
    @ApiResponse(responseCode = "201", description = "Draft purchase order created")
    public ResponseEntity<PurchaseOrderResponse> create(@Valid @RequestBody PurchaseOrderRequest request) {
        PurchaseOrderResponse result = service.create(request);
        return ResponseEntity.created(URI.create("/api/purchase-orders/" + result.id())).body(result);
    }

    @GetMapping
    @PreAuthorize(CommercialRoles.MANAGEMENT)
    @Operation(summary = "Search detailed purchase orders")
    @ApiResponse(responseCode = "200", description = "Request successful")
    public PageResponse<PurchaseOrderResponse> search(
            @RequestParam(name = "keyword", required = false) @Size(max = 100) String keyword,
            @RequestParam(name = "status", required = false) PurchaseStatus status,
            @RequestParam(name = "warehouseId", required = false) @Positive Long warehouseId,
            @RequestParam(name = "supplierId", required = false) @Positive Long supplierId,
            @RequestParam(name = "page", defaultValue = "0") @Min(0) int page,
            @RequestParam(name = "size", defaultValue = "20") @Min(1) @Max(100) int size) {
        return service.search(new PurchaseSearchRequest(keyword, status, warehouseId, supplierId), new PageRequest(page, size));
    }

    @GetMapping("/summaries")
    @PreAuthorize(CommercialRoles.ALL)
    @Operation(summary = "Search purchase summaries", description = "No purchase prices, tax rates or financial totals are included.")
    @ApiResponse(responseCode = "200", description = "Request successful")
    public PageResponse<PurchaseOrderSummaryResponse> searchSummaries(
            @RequestParam(name = "keyword", required = false) @Size(max = 100) String keyword,
            @RequestParam(name = "status", required = false) PurchaseStatus status,
            @RequestParam(name = "warehouseId", required = false) @Positive Long warehouseId,
            @RequestParam(name = "supplierId", required = false) @Positive Long supplierId,
            @RequestParam(name = "page", defaultValue = "0") @Min(0) int page,
            @RequestParam(name = "size", defaultValue = "20") @Min(1) @Max(100) int size) {
        return service.searchSummaries(new PurchaseSearchRequest(keyword, status, warehouseId, supplierId), new PageRequest(page, size));
    }

    @GetMapping("/{id}")
    @PreAuthorize(CommercialRoles.MANAGEMENT)
    @Operation(summary = "Get purchase order with financial details")
    @ApiResponse(responseCode = "200", description = "Request successful")
    public PurchaseOrderResponse getById(@PathVariable("id") @Positive Long id) {
        return service.getById(id);
    }

    @GetMapping("/{id}/summary")
    @PreAuthorize(CommercialRoles.ALL)
    @Operation(summary = "Get purchase order quantities and receipt progress")
    @ApiResponse(responseCode = "200", description = "Request successful")
    public PurchaseOrderSummaryResponse getSummary(@PathVariable("id") @Positive Long id) {
        return service.getSummary(id);
    }

    @PutMapping("/{id}")
    @PreAuthorize(CommercialRoles.MANAGEMENT)
    @Operation(summary = "Replace draft purchase order details and lines")
    @ApiResponse(responseCode = "200", description = "Request successful")
    public PurchaseOrderResponse update(@PathVariable("id") @Positive Long id, @Valid @RequestBody PurchaseOrderRequest request) {
        return service.update(id, request);
    }

    @PatchMapping("/{id}/confirm")
    @PreAuthorize(CommercialRoles.MANAGEMENT)
    @Operation(summary = "Confirm purchase order", description = "Stock is increased by reception only, not by confirmation.")
    @ApiResponse(responseCode = "200", description = "Request successful")
    public PurchaseOrderResponse confirm(@PathVariable("id") @Positive Long id) {
        return service.confirm(id);
    }

    @PatchMapping("/{id}/cancel")
    @PreAuthorize(CommercialRoles.MANAGEMENT)
    @Operation(summary = "Cancel an eligible unpaid, unreceived purchase")
    @ApiResponse(responseCode = "200", description = "Request successful")
    public PurchaseOrderResponse cancel(@PathVariable("id") @Positive Long id) {
        return service.cancel(id);
    }
}
