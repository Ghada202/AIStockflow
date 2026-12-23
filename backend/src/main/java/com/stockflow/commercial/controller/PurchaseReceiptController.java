package com.stockflow.commercial.controller;

import com.stockflow.commercial.dto.PurchaseReceiptRequest;
import com.stockflow.commercial.dto.PurchaseReceiptResponse;
import com.stockflow.commercial.service.PurchaseReceiptService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Positive;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
@Tag(name = "Purchase receipts", description = "Partial/full receipt and transaction-safe inventory entry through the V5 stock service")
@SecurityRequirement(name = "bearerAuth")
@ApiResponses({
        @ApiResponse(responseCode = "400", description = "Invalid request"),
        @ApiResponse(responseCode = "401", description = "Authentication required"),
        @ApiResponse(responseCode = "403", description = "Insufficient permissions"),
        @ApiResponse(responseCode = "404", description = "Resource not found"),
        @ApiResponse(responseCode = "409", description = "Business or data conflict")
})
public class PurchaseReceiptController {
    private final PurchaseReceiptService service;

    @PostMapping("/purchase-orders/{purchaseId}/receipts")
    @PreAuthorize(CommercialRoles.ALL)
    @Operation(summary = "Receive products for a confirmed purchase",
            description = "Reuse the exact same requestKey and line quantities when retrying. A new receipt and an identical retry both return HTTP 200. Stock posting must be enabled after rollback validation.")
    @ApiResponse(responseCode = "200", description = "Receipt recorded or original receipt returned")
    public PurchaseReceiptResponse receive(@PathVariable("purchaseId") @Positive Long purchaseId,
                                           @Valid @RequestBody PurchaseReceiptRequest request) {
        return service.receive(purchaseId, request);
    }

    @GetMapping("/purchase-orders/{purchaseId}/receipts")
    @PreAuthorize(CommercialRoles.ALL)
    @Operation(summary = "List receipt history for a purchase")
    @ApiResponse(responseCode = "200", description = "Request successful")
    public List<PurchaseReceiptResponse> getByPurchase(@PathVariable("purchaseId") @Positive Long purchaseId) {
        return service.getByPurchase(purchaseId);
    }

    @GetMapping("/purchase-receipts/{id}")
    @PreAuthorize(CommercialRoles.ALL)
    @Operation(summary = "Get receipt details without supplier financial data")
    @ApiResponse(responseCode = "200", description = "Request successful")
    public PurchaseReceiptResponse getById(@PathVariable("id") @Positive Long id) {
        return service.getById(id);
    }
}
