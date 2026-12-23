package com.stockflow.commercial.controller;

import com.stockflow.commercial.dto.CompanySettingsRequest;
import com.stockflow.commercial.dto.CompanySettingsResponse;
import com.stockflow.commercial.service.CompanySettingsService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/company-settings")
@RequiredArgsConstructor
@Tag(name = "Company settings", description = "Singleton legal and invoice configuration in TND")
@SecurityRequirement(name = "bearerAuth")
@ApiResponses({
        @ApiResponse(responseCode = "400", description = "Invalid request"),
        @ApiResponse(responseCode = "401", description = "Authentication required"),
        @ApiResponse(responseCode = "403", description = "Insufficient permissions"),
        @ApiResponse(responseCode = "404", description = "Resource not found"),
        @ApiResponse(responseCode = "409", description = "Business or data conflict")
})
public class CompanySettingsController {
    private final CompanySettingsService service;

    @GetMapping
    @PreAuthorize(CommercialRoles.MANAGEMENT)
    @Operation(summary = "Read company settings")
    @ApiResponse(responseCode = "200", description = "Request successful")
    public CompanySettingsResponse get() {
        return service.get();
    }

    @PutMapping
    @PreAuthorize(CommercialRoles.ADMIN)
    @Operation(summary = "Create or update company settings", description = "Administrator only. Does not alter previously issued invoice snapshots.")
    @ApiResponse(responseCode = "200", description = "Request successful")
    public CompanySettingsResponse update(@Valid @RequestBody CompanySettingsRequest request) {
        return service.update(request);
    }
}
