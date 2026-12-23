package com.stockflow.commercial.controller;

import com.stockflow.commercial.dto.*;
import com.stockflow.commercial.service.CustomerService;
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
@RequestMapping("/api/customers")
@RequiredArgsConstructor
@Tag(name = "Customers", description = "Customer master data and employee-safe customer selection")
@SecurityRequirement(name = "bearerAuth")
@ApiResponses({
        @ApiResponse(responseCode = "400", description = "Invalid request"),
        @ApiResponse(responseCode = "401", description = "Authentication required"),
        @ApiResponse(responseCode = "403", description = "Insufficient permissions"),
        @ApiResponse(responseCode = "404", description = "Resource not found"),
        @ApiResponse(responseCode = "409", description = "Business or data conflict")
})
public class CustomerController {
    private final CustomerService service;

    @PostMapping
    @PreAuthorize(CommercialRoles.MANAGEMENT)
    @Operation(summary = "Create customer")
    @ApiResponse(responseCode = "201", description = "Customer created")
    public ResponseEntity<CustomerResponse> create(@Valid @RequestBody CustomerRequest request) {
        CustomerResponse result = service.create(request);
        return ResponseEntity.created(URI.create("/api/customers/" + result.id())).body(result);
    }

    @GetMapping
    @PreAuthorize(CommercialRoles.MANAGEMENT)
    @Operation(summary = "Search customers with contact and tax details")
    @ApiResponse(responseCode = "200", description = "Request successful")
    public PageResponse<CustomerResponse> search(
            @RequestParam(name = "keyword", required = false) @Size(max = 100) String keyword,
            @RequestParam(name = "active", required = false) Boolean active,
            @RequestParam(name = "page", defaultValue = "0") @Min(0) int page,
            @RequestParam(name = "size", defaultValue = "20") @Min(1) @Max(100) int size) {
        return service.search(keyword, active, new PageRequest(page, size));
    }

    @GetMapping("/summaries")
    @PreAuthorize(CommercialRoles.ALL)
    @Operation(summary = "Search active customer summaries without private contact or tax details")
    @ApiResponse(responseCode = "200", description = "Request successful")
    public PageResponse<CustomerSummaryResponse> searchActive(
            @RequestParam(name = "keyword", required = false) @Size(max = 100) String keyword,
            @RequestParam(name = "page", defaultValue = "0") @Min(0) int page,
            @RequestParam(name = "size", defaultValue = "20") @Min(1) @Max(100) int size) {
        return service.searchActive(keyword, new PageRequest(page, size));
    }

    @GetMapping("/{id}")
    @PreAuthorize(CommercialRoles.MANAGEMENT)
    @Operation(summary = "Get customer details")
    @ApiResponse(responseCode = "200", description = "Request successful")
    public CustomerResponse getById(@PathVariable("id") @Positive Long id) {
        return service.getById(id);
    }

    @GetMapping("/{id}/summary")
    @PreAuthorize(CommercialRoles.ALL)
    @Operation(summary = "Get employee-safe customer summary")
    @ApiResponse(responseCode = "200", description = "Request successful")
    public CustomerSummaryResponse getSummary(@PathVariable("id") @Positive Long id) {
        return service.getSummary(id);
    }

    @PutMapping("/{id}")
    @PreAuthorize(CommercialRoles.MANAGEMENT)
    @Operation(summary = "Update customer")
    @ApiResponse(responseCode = "200", description = "Request successful")
    public CustomerResponse update(@PathVariable("id") @Positive Long id, @Valid @RequestBody CustomerRequest request) {
        return service.update(id, request);
    }

    @PatchMapping("/{id}/archive")
    @PreAuthorize(CommercialRoles.MANAGEMENT)
    @Operation(summary = "Archive customer without deleting commercial history")
    @ApiResponse(responseCode = "200", description = "Request successful")
    public CustomerResponse archive(@PathVariable("id") @Positive Long id) {
        return service.archive(id);
    }

    @PatchMapping("/{id}/restore")
    @PreAuthorize(CommercialRoles.MANAGEMENT)
    @Operation(summary = "Restore archived customer")
    @ApiResponse(responseCode = "200", description = "Request successful")
    public CustomerResponse restore(@PathVariable("id") @Positive Long id) {
        return service.restore(id);
    }
}
