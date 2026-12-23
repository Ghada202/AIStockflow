package com.stockflow.controller;

import com.stockflow.dto.transfer.StockTransferRequest;
import com.stockflow.dto.transfer.StockTransferResponse;
import com.stockflow.entity.User;
import com.stockflow.enums.TransferStatus;
import com.stockflow.repository.UserRepository;
import com.stockflow.service.StockTransferService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springdoc.core.annotations.ParameterObject;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.authentication.AuthenticationCredentialsNotFoundException;
import org.springframework.security.core.Authentication;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.net.URI;

@RestController
@RequestMapping("/api/transfers")
@RequiredArgsConstructor
@Validated
@PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
@Tag(name = "Stock Transfers", description = "Multi-product warehouse transfers and history")
@SecurityRequirement(name = "bearerAuth")
@ApiResponses({
        @ApiResponse(responseCode = "401", description = "Authentication required"),
        @ApiResponse(responseCode = "403", description = "Insufficient permissions")
})
public class StockTransferController {

    private final StockTransferService stockTransferService;
    private final UserRepository userRepository;

    @PostMapping
    @Operation(summary = "Create a pending multi-product transfer")
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Transfer created"),
            @ApiResponse(responseCode = "400", description = "Invalid transfer request"),
            @ApiResponse(responseCode = "404", description = "Resource not found"),
            @ApiResponse(responseCode = "409", description = "Insufficient stock or conflict")
    })
    public ResponseEntity<StockTransferResponse> create(
            @Valid @RequestBody StockTransferRequest request,
            @Parameter(hidden = true) Authentication authentication) {
        StockTransferResponse response = stockTransferService.create(
                request, getAuthenticatedUserId(authentication));
        return ResponseEntity.created(URI.create("/api/transfers/" + response.id()))
                .body(response);
    }

    @PatchMapping("/{id}/complete")
    @Operation(summary = "Complete a pending transfer atomically")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Transfer completed"),
            @ApiResponse(responseCode = "400", description = "Invalid transfer state"),
            @ApiResponse(responseCode = "404", description = "Transfer not found"),
            @ApiResponse(responseCode = "409", description = "Insufficient stock or conflict")
    })
    public ResponseEntity<StockTransferResponse> complete(
            @PathVariable("id") @Positive Long id,
            @Parameter(hidden = true) Authentication authentication) {
        return ResponseEntity.ok(stockTransferService.complete(
                id, getAuthenticatedUserId(authentication)));
    }

    @PatchMapping("/{id}/cancel")
    @Operation(summary = "Cancel a pending transfer without moving stock")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Transfer cancelled"),
            @ApiResponse(responseCode = "400", description = "Invalid transfer state"),
            @ApiResponse(responseCode = "404", description = "Transfer not found")
    })
    public ResponseEntity<StockTransferResponse> cancel(
            @PathVariable("id") @Positive Long id,
            @Parameter(hidden = true) Authentication authentication) {
        return ResponseEntity.ok(stockTransferService.cancel(
                id, getAuthenticatedUserId(authentication)));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get transfer details and items")
    @ApiResponse(responseCode = "404", description = "Transfer not found")
    public ResponseEntity<StockTransferResponse> getById(
            @PathVariable("id") @Positive Long id) {
        return ResponseEntity.ok(stockTransferService.getById(id));
    }

    @GetMapping("/reference/{reference}")
    @Operation(summary = "Find a transfer by exact reference")
    @ApiResponse(responseCode = "404", description = "Transfer not found")
    public ResponseEntity<StockTransferResponse> getByReference(
            @PathVariable("reference") @NotBlank @Size(max = 100) String reference) {
        return ResponseEntity.ok(stockTransferService.getByReference(reference.trim()));
    }

    @GetMapping("/search")
    @Operation(summary = "Search by exact transfer reference")
    public ResponseEntity<StockTransferResponse> search(
            @RequestParam("reference") @NotBlank @Size(max = 100) String reference) {
        return ResponseEntity.ok(stockTransferService.getByReference(reference.trim()));
    }

    @GetMapping({"", "/history"})
    @Operation(summary = "Get paginated transfer history")
    public ResponseEntity<Page<StockTransferResponse>> getAll(
            @ParameterObject @PageableDefault(size = 20, sort = {"createdAt", "id"}, direction = Sort.Direction.DESC) Pageable pageable) {
        return ResponseEntity.ok(stockTransferService.getAll(pageable));
    }

    @GetMapping("/status/{status}")
    @Operation(summary = "Filter transfers by status")
    public ResponseEntity<Page<StockTransferResponse>> getByStatus(
            @PathVariable("status") TransferStatus status,
            @ParameterObject @PageableDefault(size = 20, sort = {"createdAt", "id"}, direction = Sort.Direction.DESC) Pageable pageable) {
        return ResponseEntity.ok(stockTransferService.getByStatus(status, pageable));
    }

    @GetMapping("/warehouse/{warehouseId}")
    @Operation(summary = "Get incoming and outgoing transfers of a warehouse")
    public ResponseEntity<Page<StockTransferResponse>> getByWarehouse(
            @PathVariable("warehouseId") @Positive Long warehouseId,
            @ParameterObject @PageableDefault(size = 20, sort = {"createdAt", "id"}, direction = Sort.Direction.DESC) Pageable pageable) {
        return ResponseEntity.ok(stockTransferService.getByWarehouse(warehouseId, pageable));
    }

    @GetMapping("/user/{userId}")
    @Operation(summary = "Get transfers created by a user")
    public ResponseEntity<Page<StockTransferResponse>> getByUser(
            @PathVariable("userId") @Positive Long userId,
            @ParameterObject @PageableDefault(size = 20, sort = {"createdAt", "id"}, direction = Sort.Direction.DESC) Pageable pageable) {
        return ResponseEntity.ok(stockTransferService.getByUser(userId, pageable));
    }

    @GetMapping("/count")
    @Operation(summary = "Count all transfers")
    public ResponseEntity<Long> countAll() {
        return ResponseEntity.ok(stockTransferService.countAll());
    }

    @GetMapping("/count/status/{status}")
    @Operation(summary = "Count transfers by status")
    public ResponseEntity<Long> countByStatus(@PathVariable("status") TransferStatus status) {
        return ResponseEntity.ok(stockTransferService.countByStatus(status));
    }

    @GetMapping("/count/pending")
    @Operation(summary = "Count pending transfers")
    public ResponseEntity<Long> countPending() {
        return ResponseEntity.ok(stockTransferService.countPending());
    }

    @GetMapping("/count/completed")
    @Operation(summary = "Count completed transfers")
    public ResponseEntity<Long> countCompleted() {
        return ResponseEntity.ok(stockTransferService.countCompleted());
    }

    @GetMapping("/count/cancelled")
    @Operation(summary = "Count cancelled transfers")
    public ResponseEntity<Long> countCancelled() {
        return ResponseEntity.ok(stockTransferService.countCancelled());
    }

    private Long getAuthenticatedUserId(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()
                || authentication instanceof AnonymousAuthenticationToken) {
            throw new AuthenticationCredentialsNotFoundException("Authentication is required");
        }
        String email = authentication.getName();
        if (email == null || email.isBlank()) {
            throw new AuthenticationCredentialsNotFoundException("Invalid authenticated principal");
        }
        User user = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new AccessDeniedException("Authenticated user not found"));
        if (!user.isActive()) {
            throw new AccessDeniedException("User account is inactive");
        }
        return user.getId();
    }
}
