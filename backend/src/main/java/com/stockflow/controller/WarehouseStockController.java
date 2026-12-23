package com.stockflow.controller;

import com.stockflow.dto.warehouse.WarehouseStockRequest;
import com.stockflow.dto.warehouse.WarehouseStockResponse;
import com.stockflow.dto.warehouse.WarehouseStockSummaryResponse;
import com.stockflow.dto.warehouse.WarehouseStockMovementRequest;
import com.stockflow.dto.warehouse.WarehouseStockAdjustmentRequest;
import com.stockflow.dto.warehouse.WarehouseMinStockRequest;

import com.stockflow.dto.movement.StockMovementResponse;

import com.stockflow.entity.User;

import com.stockflow.repository.UserRepository;

import com.stockflow.service.WarehouseStockService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import lombok.RequiredArgsConstructor;

import org.springframework.http.ResponseEntity;

import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.authentication.AuthenticationCredentialsNotFoundException;
import org.springframework.security.core.Authentication;

import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.net.URI;
import java.util.List;

@RestController
@RequestMapping("/api/warehouse-stocks")
@RequiredArgsConstructor
@Validated
@Tag(
        name = "Warehouse Stocks",
        description = """
                StockFlow V5 multi-warehouse stock management.
                Supports local inventory, stock movements,
                adjustments, minimum thresholds, stock alerts
                and global inventory statistics.
                """
)
@SecurityRequirement(name = "bearerAuth")
@ApiResponses({
        @ApiResponse(
                responseCode = "401",
                description = "Authentication required"
        ),
        @ApiResponse(
                responseCode = "403",
                description = "Insufficient permissions"
        )
})
public class WarehouseStockController {

    private final WarehouseStockService warehouseStockService;

    private final UserRepository userRepository;

    // ==========================================
    // 1. CREATE WAREHOUSE STOCK
    // ==========================================

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Operation(
            summary = "Associate a product with a warehouse",
            description = """
                    Creates a local inventory record.
                    Initial stock quantity is zero.
                    """
    )
    @ApiResponses({
            @ApiResponse(
                    responseCode = "201",
                    description = "Warehouse stock created"
            ),
            @ApiResponse(
                    responseCode = "400",
                    description = "Invalid request"
            ),
            @ApiResponse(
                    responseCode = "404",
                    description = "Product or warehouse not found"
            ),
            @ApiResponse(
                    responseCode = "409",
                    description = "Warehouse stock already exists"
            )
    })
    public ResponseEntity<WarehouseStockResponse> create(

            @Valid
            @RequestBody
            WarehouseStockRequest request

    ) {

        WarehouseStockResponse response =
                warehouseStockService.create(request);

        URI location = URI.create(
                "/api/warehouse-stocks/" + response.id()
        );

        return ResponseEntity
                .created(location)
                .body(response);
    }

    // ==========================================
    // 2. GET STOCK BY ID
    // ==========================================

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Operation(summary = "Get warehouse stock by ID")
    public ResponseEntity<WarehouseStockResponse> getById(

            @PathVariable("id")
            @Positive
            Long id

    ) {

        return ResponseEntity.ok(
                warehouseStockService.getById(id)
        );
    }

    // ==========================================
    // 3. GET STOCKS BY WAREHOUSE
    // ==========================================

    @GetMapping("/warehouse/{warehouseId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Operation(summary = "Get inventory of a warehouse")
    public ResponseEntity<List<WarehouseStockResponse>>
    getByWarehouse(

            @PathVariable("warehouseId")
            @Positive
            Long warehouseId

    ) {

        return ResponseEntity.ok(
                warehouseStockService.getByWarehouse(
                        warehouseId
                )
        );
    }

    // ==========================================
    // 4. GET STOCKS BY PRODUCT
    // ==========================================

    @GetMapping("/product/{productId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Operation(
            summary = "Get product stock across warehouses"
    )
    public ResponseEntity<List<WarehouseStockResponse>>
    getByProduct(

            @PathVariable("productId")
            @Positive
            Long productId

    ) {

        return ResponseEntity.ok(
                warehouseStockService.getByProduct(
                        productId
                )
        );
    }

    // ==========================================
    // 5. GET SPECIFIC WAREHOUSE PRODUCT STOCK
    // ==========================================

    @GetMapping(
            "/warehouse/{warehouseId}/product/{productId}"
    )
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Operation(
            summary = "Get a product stock in a warehouse"
    )
    public ResponseEntity<WarehouseStockResponse> getStock(

            @PathVariable("warehouseId")
            @Positive
            Long warehouseId,

            @PathVariable("productId")
            @Positive
            Long productId

    ) {

        return ResponseEntity.ok(
                warehouseStockService.getStock(
                        warehouseId,
                        productId
                )
        );
    }

    // ==========================================
    // 6. SEARCH WAREHOUSE STOCK
    // ==========================================

    @GetMapping("/warehouse/{warehouseId}/search")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Operation(
            summary = "Search products in a warehouse"
    )
    public ResponseEntity<List<WarehouseStockResponse>>
    search(

            @PathVariable("warehouseId")
            @Positive
            Long warehouseId,

            @RequestParam("keyword")
            @NotBlank
            @Size(max = 150)
            String keyword

    ) {

        return ResponseEntity.ok(
                warehouseStockService.search(
                        warehouseId,
                        keyword.trim()
                )
        );
    }

    // ==========================================
    // 7. UPDATE LOCAL MINIMUM STOCK
    // ==========================================

    @PatchMapping(
            "/warehouse/{warehouseId}/product/{productId}/min-stock"
    )
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Operation(
            summary = "Update local minimum stock threshold"
    )
    public ResponseEntity<WarehouseStockResponse>
    updateMinStock(

            @PathVariable("warehouseId")
            @Positive
            Long warehouseId,

            @PathVariable("productId")
            @Positive
            Long productId,

            @Valid
            @RequestBody
            WarehouseMinStockRequest request

    ) {

        return ResponseEntity.ok(
                warehouseStockService.updateMinStock(
                        warehouseId,
                        productId,
                        request.minStock()
                )
        );
    }

    // ==========================================
    // 8. STOCK ENTRY
    // ==========================================

    @PostMapping("/warehouse/{warehouseId}/entry")
    @PreAuthorize(
            "hasAnyRole('ADMIN', 'MANAGER', 'EMPLOYEE')"
    )
    @Operation(
            summary = "Register a stock entry",
            description = """
                    Increases the local stock quantity and
                    synchronizes the global product quantity.
                    The authenticated user is recorded.
                    """
    )
    @ApiResponse(
            responseCode = "201",
            description = "Stock entry created"
    )
    public ResponseEntity<StockMovementResponse> entry(

            @PathVariable("warehouseId")
            @Positive
            Long warehouseId,

            @Valid
            @RequestBody
            WarehouseStockMovementRequest request,

            Authentication authentication

    ) {

        Long userId = getAuthenticatedUserId(
                authentication
        );

        StockMovementResponse response =
                warehouseStockService.entry(
                        warehouseId,
                        request.productId(),
                        request.quantity(),
                        request.reason(),
                        userId
                );

        return createdMovement(response);
    }

    // ==========================================
    // 9. STOCK EXIT
    // ==========================================

    @PostMapping("/warehouse/{warehouseId}/exit")
    @PreAuthorize(
            "hasAnyRole('ADMIN', 'MANAGER', 'EMPLOYEE')"
    )
    @Operation(
            summary = "Register a stock exit",
            description = """
                    Decreases local inventory.
                    Rejects movements with insufficient stock.
                    """
    )
    @ApiResponses({
            @ApiResponse(
                    responseCode = "201",
                    description = "Stock exit created"
            ),
            @ApiResponse(
                    responseCode = "409",
                    description = "Insufficient stock"
            )
    })
    public ResponseEntity<StockMovementResponse> exit(

            @PathVariable("warehouseId")
            @Positive
            Long warehouseId,

            @Valid
            @RequestBody
            WarehouseStockMovementRequest request,

            Authentication authentication

    ) {

        Long userId = getAuthenticatedUserId(
                authentication
        );

        StockMovementResponse response =
                warehouseStockService.exit(
                        warehouseId,
                        request.productId(),
                        request.quantity(),
                        request.reason(),
                        userId
                );

        return createdMovement(response);
    }

    // ==========================================
    // 10. PHYSICAL STOCK ADJUSTMENT
    // ==========================================

    @PostMapping("/warehouse/{warehouseId}/adjust")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Operation(
            summary = "Adjust physical stock",
            description = """
                    Sets the actual physical stock quantity.
                    An adjustment reason is mandatory.
                    """
    )
    @ApiResponse(
            responseCode = "201",
            description = "Stock adjustment created"
    )
    public ResponseEntity<StockMovementResponse> adjust(

            @PathVariable("warehouseId")
            @Positive
            Long warehouseId,

            @Valid
            @RequestBody
            WarehouseStockAdjustmentRequest request,

            Authentication authentication

    ) {

        Long userId = getAuthenticatedUserId(
                authentication
        );

        StockMovementResponse response =
                warehouseStockService.adjust(
                        warehouseId,
                        request.productId(),
                        request.targetQuantity(),
                        request.reason().trim(),
                        userId
                );

        return createdMovement(response);
    }

    // ==========================================
    // 11. GET ALL LOCAL LOW STOCKS
    // ==========================================

    @GetMapping("/low-stock")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Operation(
            summary = "Get low stock products across warehouses"
    )
    public ResponseEntity<List<WarehouseStockResponse>>
    getLowStocks() {

        return ResponseEntity.ok(
                warehouseStockService.getLowStocks()
        );
    }

    // ==========================================
    // 12. GET LOW STOCKS BY WAREHOUSE
    // ==========================================

    @GetMapping("/warehouse/{warehouseId}/low-stock")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Operation(
            summary = "Get low stock products in a warehouse"
    )
    public ResponseEntity<List<WarehouseStockResponse>>
    getLowStocksByWarehouse(

            @PathVariable("warehouseId")
            @Positive
            Long warehouseId

    ) {

        return ResponseEntity.ok(
                warehouseStockService
                        .getLowStocksByWarehouse(
                                warehouseId
                        )
        );
    }

    // ==========================================
    // 13. GET ALL LOCAL OUT OF STOCK PRODUCTS
    // ==========================================

    @GetMapping("/out-of-stock")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Operation(
            summary = "Get out of stock products across warehouses"
    )
    public ResponseEntity<List<WarehouseStockResponse>>
    getOutOfStocks() {

        return ResponseEntity.ok(
                warehouseStockService.getOutOfStocks()
        );
    }

    // ==========================================
    // 14. GET OUT OF STOCK BY WAREHOUSE
    // ==========================================

    @GetMapping("/warehouse/{warehouseId}/out-of-stock")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Operation(
            summary = "Get out of stock products in a warehouse"
    )
    public ResponseEntity<List<WarehouseStockResponse>>
    getOutOfStocksByWarehouse(

            @PathVariable("warehouseId")
            @Positive
            Long warehouseId

    ) {

        return ResponseEntity.ok(
                warehouseStockService
                        .getOutOfStocksByWarehouse(
                                warehouseId
                        )
        );
    }

    // ==========================================
    // 15. GET GLOBAL PRODUCT QUANTITY
    // ==========================================

    @GetMapping("/product/{productId}/quantity")
    @PreAuthorize(
            "hasAnyRole('ADMIN', 'MANAGER', 'EMPLOYEE')"
    )
    @Operation(
            summary = "Get global product stock quantity"
    )
    public ResponseEntity<Long> getGlobalQuantity(

            @PathVariable("productId")
            @Positive
            Long productId

    ) {

        return ResponseEntity.ok(
                warehouseStockService.getGlobalQuantity(
                        productId
                )
        );
    }

    // ==========================================
    // 16. GET WAREHOUSE TOTAL QUANTITY
    // ==========================================

    @GetMapping("/warehouse/{warehouseId}/quantity")
    @PreAuthorize(
            "hasAnyRole('ADMIN', 'MANAGER', 'EMPLOYEE')"
    )
    @Operation(
            summary = "Get total stock units in a warehouse"
    )
    public ResponseEntity<Long> getWarehouseQuantity(

            @PathVariable("warehouseId")
            @Positive
            Long warehouseId

    ) {

        return ResponseEntity.ok(
                warehouseStockService.getWarehouseQuantity(
                        warehouseId
                )
        );
    }

    // ==========================================
    // 17. GET TOTAL GLOBAL STOCK QUANTITY
    // ==========================================

    @GetMapping("/global/quantity")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Operation(
            summary = "Get total inventory units"
    )
    public ResponseEntity<Long> getTotalQuantity() {

        return ResponseEntity.ok(
                warehouseStockService.getTotalQuantity()
        );
    }

    // ==========================================
    // 18. GET WAREHOUSE FINANCIAL VALUE
    // ==========================================

    @GetMapping("/warehouse/{warehouseId}/value")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Operation(
            summary = "Get financial value of warehouse inventory"
    )
    public ResponseEntity<BigDecimal>
    getWarehouseStockValue(

            @PathVariable("warehouseId")
            @Positive
            Long warehouseId

    ) {

        return ResponseEntity.ok(
                warehouseStockService
                        .getWarehouseStockValue(
                                warehouseId
                        )
        );
    }

    // ==========================================
    // 19. GET GLOBAL FINANCIAL STOCK VALUE
    // ==========================================

    @GetMapping("/global/value")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Operation(
            summary = "Get global inventory financial value"
    )
    public ResponseEntity<BigDecimal> getGlobalStockValue() {

        return ResponseEntity.ok(
                warehouseStockService.getGlobalStockValue()
        );
    }

    // ==========================================
    // 20. SYNCHRONIZE GLOBAL PRODUCT STOCK
    // ==========================================

    @PostMapping("/product/{productId}/synchronize")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(
            summary = "Synchronize global product stock",
            description = """
                    Recalculates the global product quantity
                    from local warehouse quantities.
                    Reserved for administrative maintenance.
                    """
    )
    public ResponseEntity<Long> synchronizeGlobalStock(

            @PathVariable("productId")
            @Positive
            Long productId

    ) {

        return ResponseEntity.ok(
                warehouseStockService.synchronizeGlobalStock(
                        productId
                )
        );
    }

    // ==========================================
    // 21. EMPLOYEE SAFE WAREHOUSE STOCKS
    // ==========================================

    @GetMapping("/warehouse/{warehouseId}/summary")
    @PreAuthorize(
            "hasAnyRole('ADMIN', 'MANAGER', 'EMPLOYEE')"
    )
    @Operation(
            summary = "Get warehouse inventory without prices"
    )
    public ResponseEntity<List<WarehouseStockSummaryResponse>>
    getWarehouseSummary(

            @PathVariable("warehouseId")
            @Positive
            Long warehouseId

    ) {

        return ResponseEntity.ok(
                warehouseStockService
                        .getWarehouseStockSummaries(
                                warehouseId
                        )
        );
    }

    // ==========================================
    // 22. EMPLOYEE SAFE PRODUCT STOCKS
    // ==========================================

    @GetMapping("/product/{productId}/summary")
    @PreAuthorize(
            "hasAnyRole('ADMIN', 'MANAGER', 'EMPLOYEE')"
    )
    @Operation(
            summary = "Get product inventory without prices"
    )
    public ResponseEntity<List<WarehouseStockSummaryResponse>>
    getProductSummary(

            @PathVariable("productId")
            @Positive
            Long productId

    ) {

        return ResponseEntity.ok(
                warehouseStockService
                        .getProductStockSummaries(
                                productId
                        )
        );
    }

    // ==========================================
    // 23. EMPLOYEE SAFE STOCK SEARCH
    // ==========================================

    @GetMapping("/warehouse/{warehouseId}/search/summary")
    @PreAuthorize(
            "hasAnyRole('ADMIN', 'MANAGER', 'EMPLOYEE')"
    )
    @Operation(
            summary = "Search warehouse inventory without prices"
    )
    public ResponseEntity<List<WarehouseStockSummaryResponse>>
    searchSummary(

            @PathVariable("warehouseId")
            @Positive
            Long warehouseId,

            @RequestParam("keyword")
            @NotBlank
            @Size(max = 150)
            String keyword

    ) {

        return ResponseEntity.ok(
                warehouseStockService.searchStockSummaries(
                        warehouseId,
                        keyword.trim()
                )
        );
    }

    // ==========================================
    // PRIVATE - CREATED MOVEMENT RESPONSE
    // ==========================================

    private ResponseEntity<StockMovementResponse>
    createdMovement(StockMovementResponse response) {

        URI location = URI.create(
                "/api/movements/" + response.id()
        );

        return ResponseEntity
                .created(location)
                .body(response);
    }

    // ==========================================
    // PRIVATE - AUTHENTICATED JWT USER
    // ==========================================

    private Long getAuthenticatedUserId(
            Authentication authentication
    ) {

        if (authentication == null
                || !authentication.isAuthenticated()
                || authentication
                instanceof AnonymousAuthenticationToken) {

            throw new AuthenticationCredentialsNotFoundException(
                    "Authentication is required"
            );
        }

        String email = authentication.getName();

        if (email == null || email.isBlank()) {

            throw new AuthenticationCredentialsNotFoundException(
                    "Invalid authenticated principal"
            );
        }

        User user = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() ->
                        new AccessDeniedException(
                                "Authenticated user not found"
                        )
                );

        if (!user.isActive()) {

            throw new AccessDeniedException(
                    "User account is inactive"
            );
        }

        return user.getId();
    }
}

