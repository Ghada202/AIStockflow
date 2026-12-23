package com.stockflow.controller;

import com.stockflow.dto.notification.NotificationResponse;
import com.stockflow.dto.notification.NotificationStatsResponse;
import com.stockflow.enums.NotificationScope;
import com.stockflow.enums.NotificationType;
import com.stockflow.service.NotificationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.constraints.Positive;
import lombok.RequiredArgsConstructor;
import org.springdoc.core.annotations.ParameterObject;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/notifications")
@RequiredArgsConstructor
@Validated
@PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
@Tag(name = "Notifications", description = "Global, warehouse and transfer notifications")
@SecurityRequirement(name = "bearerAuth")
@ApiResponses({
        @ApiResponse(responseCode = "401", description = "Authentication required"),
        @ApiResponse(responseCode = "403", description = "Insufficient permissions")
})
public class NotificationController {
    private final NotificationService notificationService;

    @GetMapping
    @Operation(summary = "List notifications (legacy array response)")
    public ResponseEntity<List<NotificationResponse>> getAll() {
        return ResponseEntity.ok(notificationService.getAll());
    }

    @GetMapping("/unresolved")
    @Operation(summary = "List unresolved notifications (legacy array response)")
    public ResponseEntity<List<NotificationResponse>> getUnresolved() {
        return ResponseEntity.ok(notificationService.getUnresolved());
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get notification by ID")
    public ResponseEntity<NotificationResponse> getById(@PathVariable("id") @Positive Long id) {
        return ResponseEntity.ok(notificationService.getById(id));
    }

    @GetMapping("/product/{productId}")
    @Operation(summary = "List notifications associated with a product")
    public ResponseEntity<List<NotificationResponse>> getByProduct(@PathVariable("productId") @Positive Long productId) {
        return ResponseEntity.ok(notificationService.getByProduct(productId));
    }

    @GetMapping("/page")
    @Operation(summary = "List all notifications with pagination")
    public ResponseEntity<Page<NotificationResponse>> getPage(@ParameterObject @PageableDefault(size = 20) Pageable pageable) {
        return ResponseEntity.ok(notificationService.getAll(normalize(pageable)));
    }

    @GetMapping("/unresolved/page")
    @Operation(summary = "List unresolved notifications with pagination")
    public ResponseEntity<Page<NotificationResponse>> getUnresolvedPage(@ParameterObject @PageableDefault(size = 20) Pageable pageable) {
        return ResponseEntity.ok(notificationService.getUnresolved(normalize(pageable)));
    }

    @GetMapping("/warehouse/{warehouseId}")
    @Operation(summary = "List notifications for a warehouse")
    public ResponseEntity<Page<NotificationResponse>> getByWarehouse(@PathVariable("warehouseId") @Positive Long warehouseId, @ParameterObject @PageableDefault(size = 20) Pageable pageable) {
        return ResponseEntity.ok(notificationService.getByWarehouse(warehouseId, normalize(pageable)));
    }

    @GetMapping("/transfer/{transferId}")
    @Operation(summary = "List notifications for a transfer")
    public ResponseEntity<Page<NotificationResponse>> getByTransfer(@PathVariable("transferId") @Positive Long transferId, @ParameterObject @PageableDefault(size = 20) Pageable pageable) {
        return ResponseEntity.ok(notificationService.getByTransfer(transferId, normalize(pageable)));
    }

    @GetMapping("/scope/{scope}")
    @Operation(summary = "Filter notifications by scope")
    public ResponseEntity<Page<NotificationResponse>> getByScope(@PathVariable("scope") NotificationScope scope, @ParameterObject @PageableDefault(size = 20) Pageable pageable) {
        return ResponseEntity.ok(notificationService.getByScope(scope, normalize(pageable)));
    }

    @GetMapping("/type/{type}")
    @Operation(summary = "Filter notifications by type")
    public ResponseEntity<Page<NotificationResponse>> getByType(@PathVariable("type") NotificationType type, @ParameterObject @PageableDefault(size = 20) Pageable pageable) {
        return ResponseEntity.ok(notificationService.getByType(type, normalize(pageable)));
    }

    @GetMapping("/search")
    @Operation(summary = "Search using optional scope, type and resolved filters")
    public ResponseEntity<Page<NotificationResponse>> search(
            @RequestParam(name = "scope", required = false) NotificationScope scope,
            @RequestParam(name = "type", required = false) NotificationType type,
            @RequestParam(name = "resolved", required = false) Boolean resolved,
            @ParameterObject @PageableDefault(size = 20) Pageable pageable) {
        return ResponseEntity.ok(notificationService.search(scope, type, resolved, normalize(pageable)));
    }

    @GetMapping("/count")
    @Operation(summary = "Count all notifications")
    public ResponseEntity<Long> count() {
        return ResponseEntity.ok(notificationService.count());
    }

    @GetMapping("/count/unresolved")
    @Operation(summary = "Count unresolved notifications")
    public ResponseEntity<Long> countUnresolved() {
        return ResponseEntity.ok(notificationService.countUnresolved());
    }

    @GetMapping("/count/global/unresolved")
    @Operation(summary = "Count unresolved global notifications")
    public ResponseEntity<Long> countGlobalUnresolved() {
        return ResponseEntity.ok(notificationService.countGlobalUnresolved());
    }

    @GetMapping("/count/warehouse/unresolved")
    @Operation(summary = "Count unresolved warehouse notifications")
    public ResponseEntity<Long> countWarehouseUnresolved() {
        return ResponseEntity.ok(notificationService.countWarehouseUnresolved());
    }

    @GetMapping("/stats")
    @Operation(summary = "Get notification statistics")
    public ResponseEntity<NotificationStatsResponse> getStats() {
        return ResponseEntity.ok(notificationService.getStats());
    }

    @PatchMapping("/{id}/resolve")
    @Operation(summary = "Resolve an eligible notification", description = "Only terminal transfer notifications can be manually resolved. Stock alerts are synchronized by the business services.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Notification resolved"),
            @ApiResponse(responseCode = "400", description = "Notification cannot be manually resolved"),
            @ApiResponse(responseCode = "404", description = "Notification not found")
    })
    public ResponseEntity<NotificationResponse> resolve(@PathVariable("id") @Positive Long id) {
        return ResponseEntity.ok(notificationService.resolve(id));
    }

    private Pageable normalize(Pageable pageable) {
        Sort sort = Sort.by(Sort.Direction.DESC, "createdAt", "id");
        if (pageable == null || pageable.isUnpaged()) {
            return PageRequest.of(0, 20, sort);
        }
        return PageRequest.of(pageable.getPageNumber(), Math.min(100, Math.max(1, pageable.getPageSize())), sort);
    }
}

