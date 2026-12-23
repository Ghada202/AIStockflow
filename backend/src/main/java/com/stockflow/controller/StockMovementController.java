
package com.stockflow.controller;

import com.stockflow.dto.movement.StockMovementRequest;
import com.stockflow.dto.movement.StockMovementResponse;
import com.stockflow.enums.MovementType;
import com.stockflow.service.StockMovementService;
import com.stockflow.service.UserService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import io.swagger.v3.oas.annotations.tags.Tag;
@RestController
@RequestMapping("/api/movements")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'EMPLOYEE')")
@Tag(name = "Stock Movements")
public class StockMovementController {

    private final StockMovementService stockMovementService;
    private final UserService userService;

    // Create stock movement
    @PostMapping
    @PreAuthorize("""
        hasAnyRole('ADMIN', 'MANAGER') or
        (hasRole('EMPLOYEE') and
         #request != null and
         #request.type() != null and
         #request.type().name() != 'ADJUSTMENT')
        """)
    public ResponseEntity<StockMovementResponse> create(
            @Valid @RequestBody StockMovementRequest request,
            Authentication authentication) {

        Long userId = userService
                .getByEmail(authentication.getName())
                .id();

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(stockMovementService.create(request, userId));
    }

    // Get all movements with pagination
    @GetMapping
    public ResponseEntity<Page<StockMovementResponse>> getAll(
            @PageableDefault(
                    size = 20,
                    sort = {"createdAt", "id"},
                    direction = Sort.Direction.DESC
            ) Pageable pageable) {

        return ResponseEntity.ok(
                stockMovementService.getAll(pageable)
        );
    }

    // Get movement by ID
    @GetMapping("/{id}")
    public ResponseEntity<StockMovementResponse> getById(
            @PathVariable Long id) {

        return ResponseEntity.ok(
                stockMovementService.getById(id)
        );
    }

    // Get movements by product
    @GetMapping("/product/{productId}")
    public ResponseEntity<Page<StockMovementResponse>> getByProduct(
            @PathVariable Long productId,
            @PageableDefault(
                    size = 20,
                    sort = {"createdAt", "id"},
                    direction = Sort.Direction.DESC
            ) Pageable pageable) {

        return ResponseEntity.ok(
                stockMovementService.getByProduct(productId, pageable)
        );
    }

    // Get movements by type
    @GetMapping("/type/{type}")
    public ResponseEntity<Page<StockMovementResponse>> getByType(
            @PathVariable MovementType type,
            @PageableDefault(
                    size = 20,
                    sort = {"createdAt", "id"},
                    direction = Sort.Direction.DESC
            ) Pageable pageable) {

        return ResponseEntity.ok(
                stockMovementService.getByType(type, pageable)
        );
    }

    // Get movements by user
    @GetMapping("/user/{userId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<Page<StockMovementResponse>> getByUser(
            @PathVariable Long userId,
            @PageableDefault(
                    size = 20,
                    sort = {"createdAt", "id"},
                    direction = Sort.Direction.DESC
            ) Pageable pageable) {

        return ResponseEntity.ok(
                stockMovementService.getByUser(userId, pageable)
        );
    }

    // Count movements
    @GetMapping("/count")
    public ResponseEntity<Long> count() {

        return ResponseEntity.ok(
                stockMovementService.countMovements()
        );
    }
}
