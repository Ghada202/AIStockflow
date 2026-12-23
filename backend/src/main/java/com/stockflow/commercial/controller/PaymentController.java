package com.stockflow.commercial.controller;

import com.stockflow.commercial.dto.*;
import com.stockflow.commercial.service.PaymentService;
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
@Tag(name = "Payments", description = "Record customer receipts and supplier payments; no online payment gateway")
@SecurityRequirement(name = "bearerAuth")
@ApiResponses({
        @ApiResponse(responseCode = "400", description = "Invalid request"),
        @ApiResponse(responseCode = "401", description = "Authentication required"),
        @ApiResponse(responseCode = "403", description = "Insufficient permissions"),
        @ApiResponse(responseCode = "404", description = "Resource not found"),
        @ApiResponse(responseCode = "409", description = "Business or data conflict")
})
public class PaymentController {
    private final PaymentService service;

    @PostMapping("/invoices/{invoiceId}/payments")
    @PreAuthorize(CommercialRoles.ALL)
    @Operation(summary = "Record invoice payment", description = "Use the same requestKey and payload on retries. Does not transfer money online.")
    @ApiResponse(responseCode = "200", description = "Payment recorded or original payment returned")
    public InvoicePaymentResponse payInvoice(@PathVariable("invoiceId") @Positive Long invoiceId,
                                             @Valid @RequestBody InvoicePaymentRequest request) {
        return service.payInvoice(invoiceId, request);
    }

    @PostMapping("/purchase-orders/{purchaseId}/payments")
    @PreAuthorize(CommercialRoles.MANAGEMENT)
    @Operation(summary = "Record supplier payment", description = "Management only; same request key and payload return the original payment.")
    @ApiResponse(responseCode = "200", description = "Payment recorded or original payment returned")
    public PaymentResponse payPurchase(@PathVariable("purchaseId") @Positive Long purchaseId,
                                       @Valid @RequestBody PurchasePaymentRequest request) {
        return service.payPurchase(purchaseId, request);
    }

    @GetMapping("/invoices/{invoiceId}/payments")
    @PreAuthorize(CommercialRoles.ALL)
    @Operation(summary = "List invoice payment history")
    @ApiResponse(responseCode = "200", description = "Request successful")
    public List<InvoicePaymentResponse> getInvoicePayments(@PathVariable("invoiceId") @Positive Long invoiceId) {
        return service.getInvoicePayments(invoiceId);
    }

    @GetMapping("/purchase-orders/{purchaseId}/payments")
    @PreAuthorize(CommercialRoles.MANAGEMENT)
    @Operation(summary = "List supplier payment history")
    @ApiResponse(responseCode = "200", description = "Request successful")
    public List<PaymentResponse> getPurchasePayments(@PathVariable("purchaseId") @Positive Long purchaseId) {
        return service.getPurchasePayments(purchaseId);
    }

    @GetMapping("/payments/{id}")
    @PreAuthorize(CommercialRoles.MANAGEMENT)
    @Operation(summary = "Get payment details (management only)")
    @ApiResponse(responseCode = "200", description = "Request successful")
    public PaymentResponse getById(@PathVariable("id") @Positive Long id) {
        return service.getById(id);
    }

    @GetMapping("/payments/{id}/invoice")
    @PreAuthorize(CommercialRoles.ALL)
    @Operation(summary = "Get invoice payment only", description = "Rejects supplier payments even when their identifiers are known.")
    @ApiResponse(responseCode = "200", description = "Request successful")
    public InvoicePaymentResponse getInvoicePayment(@PathVariable("id") @Positive Long id) {
        return service.getInvoicePayment(id);
    }
}
