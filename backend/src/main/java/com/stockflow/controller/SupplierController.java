
package com.stockflow.controller;

import com.stockflow.dto.supplier.SupplierRequest;
import com.stockflow.dto.supplier.SupplierResponse;
import com.stockflow.service.SupplierService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import io.swagger.v3.oas.annotations.tags.Tag;
@RestController
@RequestMapping("/api/suppliers")
@RequiredArgsConstructor
@Tag(name = "Suppliers")
public class SupplierController {

    private final SupplierService supplierService;

    // Create supplier
    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<SupplierResponse> create(
            @Valid @RequestBody SupplierRequest request) {

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(supplierService.create(request));
    }

    // Get all suppliers
    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'EMPLOYEE')")
    public ResponseEntity<List<SupplierResponse>> getAll() {

        return ResponseEntity.ok(supplierService.getAll());
    }

    // Get active suppliers
    @GetMapping("/active")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'EMPLOYEE')")
    public ResponseEntity<List<SupplierResponse>> getActive() {

        return ResponseEntity.ok(
                supplierService.getActiveSuppliers()
        );
    }

    // Search suppliers
    @GetMapping("/search")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'EMPLOYEE')")
    public ResponseEntity<List<SupplierResponse>> search(
            @RequestParam String keyword) {

        return ResponseEntity.ok(
                supplierService.search(keyword)
        );
    }

    // Get supplier by ID
    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'EMPLOYEE')")
    public ResponseEntity<SupplierResponse> getById(
            @PathVariable Long id) {

        return ResponseEntity.ok(supplierService.getById(id));
    }

    // Update supplier
    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<SupplierResponse> update(
            @PathVariable Long id,
            @Valid @RequestBody SupplierRequest request) {

        return ResponseEntity.ok(
                supplierService.update(id, request)
        );
    }

    // Archive supplier
    @PatchMapping("/{id}/archive")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<Void> archive(
            @PathVariable Long id) {

        supplierService.archive(id);

        return ResponseEntity.noContent().build();
    }

    // Restore supplier
    @PatchMapping("/{id}/restore")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<Void> restore(
            @PathVariable Long id) {

        supplierService.restore(id);

        return ResponseEntity.noContent().build();
    }
}
