
package com.stockflow.controller;

import com.stockflow.dto.warehouse.WarehouseRequest;
import com.stockflow.dto.warehouse.WarehouseResponse;
import com.stockflow.dto.warehouse.WarehouseDashboardResponse;
import com.stockflow.dto.warehouse.WarehouseSummaryResponse;

import com.stockflow.service.WarehouseService;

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

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import java.net.URI;
import java.util.List;

@RestController
@RequestMapping("/api/warehouses")
@RequiredArgsConstructor
@Validated
@Tag(
        name = "Warehouses",
        description = """
                StockFlow V5 warehouse management API.
                Supports warehouse creation, modification,
                archiving, restoration, search, statistics
                and default warehouse management.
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
public class WarehouseController {

    private final WarehouseService warehouseService;

    // ==========================================
    // 1. CREATE WAREHOUSE
    // ==========================================

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(
            summary = "Create a warehouse",
            description = "Creates a new active warehouse."
    )
    @ApiResponses({
            @ApiResponse(
                    responseCode = "201",
                    description = "Warehouse created successfully"
            ),
            @ApiResponse(
                    responseCode = "400",
                    description = "Invalid warehouse data"
            ),
            @ApiResponse(
                    responseCode = "409",
                    description = "Warehouse code already exists"
            )
    })
    public ResponseEntity<WarehouseResponse> create(

            @Valid
            @RequestBody
            WarehouseRequest request

    ) {

        WarehouseResponse response =
                warehouseService.create(request);

        URI location = ServletUriComponentsBuilder
                .fromCurrentRequest()
                .path("/{id}")
                .buildAndExpand(response.id())
                .toUri();

        return ResponseEntity
                .created(location)
                .body(response);
    }

    // ==========================================
    // 2. UPDATE WAREHOUSE
    // ==========================================

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(
            summary = "Update a warehouse",
            description = "Updates warehouse information."
    )
    @ApiResponses({
            @ApiResponse(
                    responseCode = "200",
                    description = "Warehouse updated successfully"
            ),
            @ApiResponse(
                    responseCode = "400",
                    description = "Invalid warehouse data"
            ),
            @ApiResponse(
                    responseCode = "404",
                    description = "Warehouse not found"
            ),
            @ApiResponse(
                    responseCode = "409",
                    description = "Warehouse code already exists"
            )
    })
    public ResponseEntity<WarehouseResponse> update(

            @Parameter(description = "Warehouse ID")
            @PathVariable("id")
            @Positive
            Long id,

            @Valid
            @RequestBody
            WarehouseRequest request

    ) {

        return ResponseEntity.ok(
                warehouseService.update(id, request)
        );
    }

    // ==========================================
    // 3. GET ALL WAREHOUSES
    // ==========================================

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Operation(
            summary = "Get all warehouses",
            description = "Returns active and archived warehouses."
    )
    public ResponseEntity<List<WarehouseResponse>> getAll() {

        return ResponseEntity.ok(
                warehouseService.getAll()
        );
    }

    // ==========================================
    // 4. GET WAREHOUSE BY ID
    // ==========================================

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Operation(summary = "Get warehouse by ID")
    @ApiResponse(
            responseCode = "404",
            description = "Warehouse not found"
    )
    public ResponseEntity<WarehouseResponse> getById(

            @PathVariable("id")
            @Positive
            Long id

    ) {

        return ResponseEntity.ok(
                warehouseService.getById(id)
        );
    }

    // ==========================================
    // 5. GET WAREHOUSE BY CODE
    // ==========================================

    @GetMapping("/code/{code}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Operation(summary = "Get warehouse by code")
    @ApiResponse(
            responseCode = "404",
            description = "Warehouse not found"
    )
    public ResponseEntity<WarehouseResponse> getByCode(

            @Parameter(
                    description = "Warehouse code",
                    example = "WH-001"
            )
            @PathVariable("code")
            @NotBlank
            @Size(max = 50)
            String code

    ) {

        return ResponseEntity.ok(
                warehouseService.getByCode(code)
        );
    }

    // ==========================================
    // 6. GET ACTIVE WAREHOUSES
    // ==========================================

    @GetMapping("/active")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Operation(summary = "Get active warehouses")
    public ResponseEntity<List<WarehouseResponse>>
    getActiveWarehouses() {

        return ResponseEntity.ok(
                warehouseService.getActiveWarehouses()
        );
    }

    // ==========================================
    // 7. GET ACTIVE WAREHOUSE OPTIONS
    // ==========================================

    @GetMapping("/active/summary")
    @PreAuthorize(
            "hasAnyRole('ADMIN', 'MANAGER', 'EMPLOYEE')"
    )
    @Operation(
            summary = "Get active warehouse options",
            description = """
                    Returns simplified warehouse information
                    without financial data.
                    Available to all authenticated roles.
                    """
    )
    public ResponseEntity<List<WarehouseSummaryResponse>>
    getActiveWarehouseSummary() {

        List<WarehouseSummaryResponse> response =
                warehouseService.getActiveWarehouses()
                        .stream()
                        .map(WarehouseSummaryResponse::from)
                        .toList();

        return ResponseEntity.ok(response);
    }

    // ==========================================
    // 8. GET ARCHIVED WAREHOUSES
    // ==========================================

    @GetMapping("/archived")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Operation(summary = "Get archived warehouses")
    public ResponseEntity<List<WarehouseResponse>>
    getArchivedWarehouses() {

        return ResponseEntity.ok(
                warehouseService.getArchivedWarehouses()
        );
    }

    // ==========================================
    // 9. SEARCH WAREHOUSES
    // ==========================================

    @GetMapping("/search")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Operation(
            summary = "Search warehouses",
            description = "Searches active warehouses by keyword."
    )
    public ResponseEntity<List<WarehouseResponse>> search(

            @Parameter(
                    description = "Search keyword",
                    example = "Tunis"
            )
            @RequestParam("keyword")
            @NotBlank
            @Size(max = 150)
            String keyword

    ) {

        return ResponseEntity.ok(
                warehouseService.search(keyword.trim())
        );
    }

    // ==========================================
    // 10. ARCHIVE WAREHOUSE
    // ==========================================

    @PatchMapping("/{id}/archive")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(
            summary = "Archive a warehouse",
            description = """
                    Archives a warehouse without deleting
                    historical stock movements.

                    The default warehouse cannot be archived.
                    Warehouses with remaining stock or pending
                    transfers cannot be archived.
                    """
    )
    @ApiResponses({
            @ApiResponse(
                    responseCode = "204",
                    description = "Warehouse archived successfully"
            ),
            @ApiResponse(
                    responseCode = "400",
                    description = "Warehouse cannot be archived"
            ),
            @ApiResponse(
                    responseCode = "404",
                    description = "Warehouse not found"
            )
    })
    public ResponseEntity<Void> archive(

            @PathVariable("id")
            @Positive
            Long id

    ) {

        warehouseService.archive(id);

        return ResponseEntity.noContent().build();
    }

    // ==========================================
    // 11. RESTORE WAREHOUSE
    // ==========================================

    @PatchMapping("/{id}/restore")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(
            summary = "Restore a warehouse",
            description = "Reactivates an archived warehouse."
    )
    @ApiResponses({
            @ApiResponse(
                    responseCode = "204",
                    description = "Warehouse restored successfully"
            ),
            @ApiResponse(
                    responseCode = "404",
                    description = "Warehouse not found"
            )
    })
    public ResponseEntity<Void> restore(

            @PathVariable("id")
            @Positive
            Long id

    ) {

        warehouseService.restore(id);

        return ResponseEntity.noContent().build();
    }

    // ==========================================
    // 12. SET DEFAULT WAREHOUSE
    // ==========================================

    @PatchMapping("/{id}/default")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(
            summary = "Set default warehouse",
            description = """
                    Defines an active warehouse as the
                    default warehouse.
                    Only one default warehouse is allowed.
                    """
    )
    @ApiResponses({
            @ApiResponse(
                    responseCode = "200",
                    description = "Default warehouse updated"
            ),
            @ApiResponse(
                    responseCode = "400",
                    description = "Warehouse is inactive"
            ),
            @ApiResponse(
                    responseCode = "404",
                    description = "Warehouse not found"
            )
    })
    public ResponseEntity<WarehouseResponse>
    setDefaultWarehouse(

            @PathVariable("id")
            @Positive
            Long id

    ) {

        return ResponseEntity.ok(
                warehouseService.setDefaultWarehouse(id)
        );
    }

    // ==========================================
    // 13. GET DEFAULT WAREHOUSE
    // ==========================================

    @GetMapping("/default")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Operation(summary = "Get default warehouse")
    public ResponseEntity<WarehouseResponse>
    getDefaultWarehouse() {

        return ResponseEntity.ok(
                warehouseService.getDefaultWarehouse()
        );
    }

    // ==========================================
    // 14. GET DEFAULT WAREHOUSE SUMMARY
    // ==========================================

    @GetMapping("/default/summary")
    @PreAuthorize(
            "hasAnyRole('ADMIN', 'MANAGER', 'EMPLOYEE')"
    )
    @Operation(
            summary = "Get default warehouse summary",
            description = "Returns the default warehouse without financial data."
    )
    public ResponseEntity<WarehouseSummaryResponse>
    getDefaultWarehouseSummary() {

        WarehouseResponse warehouse =
                warehouseService.getDefaultWarehouse();

        return ResponseEntity.ok(
                WarehouseSummaryResponse.from(warehouse)
        );
    }

    // ==========================================
    // 15. WAREHOUSE DASHBOARD
    // ==========================================

    @GetMapping("/{id}/dashboard")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Operation(
            summary = "Get warehouse dashboard",
            description = """
                    Returns warehouse statistics including
                    total products, stock units, stock value,
                    low stock, out of stock, transfers
                    and daily stock movements.
                    """
    )
    @ApiResponse(
            responseCode = "404",
            description = "Warehouse not found"
    )
    public ResponseEntity<WarehouseDashboardResponse>
    getDashboard(

            @PathVariable("id")
            @Positive
            Long id

    ) {

        return ResponseEntity.ok(
                warehouseService.getDashboard(id)
        );
    }

    // ==========================================
    // 16. COUNT ALL WAREHOUSES
    // ==========================================

    @GetMapping("/count")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Operation(summary = "Count all warehouses")
    public ResponseEntity<Long> countAllWarehouses() {

        return ResponseEntity.ok(
                warehouseService.countAllWarehouses()
        );
    }

    // ==========================================
    // 17. COUNT ACTIVE WAREHOUSES
    // ==========================================

    @GetMapping("/count/active")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Operation(summary = "Count active warehouses")
    public ResponseEntity<Long> countActiveWarehouses() {

        return ResponseEntity.ok(
                warehouseService.countActiveWarehouses()
        );
    }

    // ==========================================
    // 18. COUNT ARCHIVED WAREHOUSES
    // ==========================================

    @GetMapping("/count/archived")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Operation(summary = "Count archived warehouses")
    public ResponseEntity<Long> countArchivedWarehouses() {

        return ResponseEntity.ok(
                warehouseService.countArchivedWarehouses()
        );
    }
}
