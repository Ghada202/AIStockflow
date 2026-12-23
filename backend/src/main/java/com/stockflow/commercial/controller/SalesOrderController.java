package com.stockflow.commercial.controller;

import com.stockflow.commercial.dto.*;
import com.stockflow.commercial.enums.SalesStatus;
import com.stockflow.commercial.service.SalesOrderService;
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
@RequestMapping("/api/sales-orders")
@RequiredArgsConstructor
@Tag(name = "Sales orders", description = "Multi-warehouse sales, confirmation and invoice issuance")
@SecurityRequirement(name = "bearerAuth")
@ApiResponses({
        @ApiResponse(responseCode = "400", description = "Invalid request"),
        @ApiResponse(responseCode = "401", description = "Authentication required"),
        @ApiResponse(responseCode = "403", description = "Insufficient permissions"),
        @ApiResponse(responseCode = "404", description = "Resource not found"),
        @ApiResponse(responseCode = "409", description = "Business or data conflict")
})
public class SalesOrderController {
    private final SalesOrderService service;

    @PostMapping
    @PreAuthorize(CommercialRoles.ALL)
    @Operation(summary = "Create a draft sale", description = "Prices are resolved on the server. A draft does not reserve or deduct stock.")
    @ApiResponse(responseCode = "201", description = "Draft sale created")
    public ResponseEntity<SalesOrderResponse> create(@Valid @RequestBody SalesOrderRequest request) {
        SalesOrderResponse result = service.create(request);
        return ResponseEntity.created(URI.create("/api/sales-orders/" + result.id())).body(result);
    }

    @GetMapping
    @PreAuthorize(CommercialRoles.ALL)
    @Operation(summary = "Search sales without internal cost or profit data")
    @ApiResponse(responseCode = "200", description = "Request successful")
    public PageResponse<SalesOrderResponse> search(
            @RequestParam(name = "keyword", required = false) @Size(max = 100) String keyword,
            @RequestParam(name = "status", required = false) SalesStatus status,
            @RequestParam(name = "warehouseId", required = false) @Positive Long warehouseId,
            @RequestParam(name = "customerId", required = false) @Positive Long customerId,
            @RequestParam(name = "page", defaultValue = "0") @Min(0) int page,
            @RequestParam(name = "size", defaultValue = "20") @Min(1) @Max(100) int size) {
        return service.search(new SalesSearchRequest(keyword, status, warehouseId, customerId), new PageRequest(page, size));
    }

    @GetMapping("/management")
    @PreAuthorize(CommercialRoles.MANAGEMENT)
    @Operation(summary = "Search sales with internal costs and gross profits")
    @ApiResponse(responseCode = "200", description = "Request successful")
    public PageResponse<SalesOrderManagementResponse> searchManagement(
            @RequestParam(name = "keyword", required = false) @Size(max = 100) String keyword,
            @RequestParam(name = "status", required = false) SalesStatus status,
            @RequestParam(name = "warehouseId", required = false) @Positive Long warehouseId,
            @RequestParam(name = "customerId", required = false) @Positive Long customerId,
            @RequestParam(name = "page", defaultValue = "0") @Min(0) int page,
            @RequestParam(name = "size", defaultValue = "20") @Min(1) @Max(100) int size) {
        return service.searchManagement(new SalesSearchRequest(keyword, status, warehouseId, customerId), new PageRequest(page, size));
    }

    @GetMapping("/{id}")
    @PreAuthorize(CommercialRoles.ALL)
    @Operation(summary = "Get employee-safe sales order")
    @ApiResponse(responseCode = "200", description = "Request successful")
    public SalesOrderResponse getById(@PathVariable("id") @Positive Long id) {
        return service.getById(id);
    }

    @GetMapping("/{id}/management")
    @PreAuthorize(CommercialRoles.MANAGEMENT)
    @Operation(summary = "Get sales order with costs and gross profit")
    @ApiResponse(responseCode = "200", description = "Request successful")
    public SalesOrderManagementResponse getManagementById(@PathVariable("id") @Positive Long id) {
        return service.getManagementById(id);
    }

    @PutMapping("/{id}")
    @PreAuthorize(CommercialRoles.ALL)
    @Operation(summary = "Replace draft sales order lines", description = "Employees may edit only their own draft; management may edit all eligible drafts.")
    @ApiResponse(responseCode = "200", description = "Request successful")
    public SalesOrderResponse update(@PathVariable("id") @Positive Long id, @Valid @RequestBody SalesOrderRequest request) {
        return service.update(id, request);
    }

    @PatchMapping("/{id}/confirm")
    @PreAuthorize(CommercialRoles.ALL)
    @Operation(summary = "Confirm sale and issue invoice", description = "Deducts inventory and issues one invoice in the commercial transaction. Repeated confirmed requests do not deduct stock again. Stock posting must be enabled after rollback validation.")
    @ApiResponse(responseCode = "200", description = "Request successful")
    public SalesOrderResponse confirm(@PathVariable("id") @Positive Long id) {
        return service.confirm(id);
    }

    @PatchMapping("/{id}/cancel")
    @PreAuthorize(CommercialRoles.ALL)
    @Operation(summary = "Cancel draft sale", description = "Confirmed sales require a future returns/credit note workflow.")
    @ApiResponse(responseCode = "200", description = "Request successful")
    public SalesOrderResponse cancel(@PathVariable("id") @Positive Long id) {
        return service.cancel(id);
    }
}
