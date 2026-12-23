
package com.stockflow.controller;

import com.stockflow.dto.product.ProductRequest;
import com.stockflow.dto.product.ProductResponse;
import com.stockflow.service.ProductService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import io.swagger.v3.oas.annotations.tags.Tag;
@RestController
@RequestMapping("/api/products")
@RequiredArgsConstructor
@Tag(name = "Products")
public class ProductController {

    private final ProductService productService;

    // Create product
    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<ProductResponse> create(
            @Valid @RequestBody ProductRequest request) {

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(productService.create(request));
    }

    // Get all products
    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'EMPLOYEE')")
    public ResponseEntity<List<ProductResponse>> getAll() {

        return ResponseEntity.ok(productService.getAll());
    }

    // Get active products
    @GetMapping("/active")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'EMPLOYEE')")
    public ResponseEntity<List<ProductResponse>> getActive() {

        return ResponseEntity.ok(
                productService.getActiveProducts()
        );
    }

    // Get product by ID
    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'EMPLOYEE')")
    public ResponseEntity<ProductResponse> getById(
            @PathVariable Long id) {

        return ResponseEntity.ok(productService.getById(id));
    }

    // Get product by SKU
    @GetMapping("/sku/{sku}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'EMPLOYEE')")
    public ResponseEntity<ProductResponse> getBySku(
            @PathVariable String sku) {

        return ResponseEntity.ok(
                productService.getBySku(sku)
        );
    }

    // Search products
    @GetMapping("/search")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'EMPLOYEE')")
    public ResponseEntity<List<ProductResponse>> search(
            @RequestParam String keyword) {

        return ResponseEntity.ok(
                productService.search(keyword)
        );
    }

    // Get products by category
    @GetMapping("/category/{categoryId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'EMPLOYEE')")
    public ResponseEntity<List<ProductResponse>> getByCategory(
            @PathVariable Long categoryId) {

        return ResponseEntity.ok(
                productService.getByCategory(categoryId)
        );
    }

    // Get products by supplier
    @GetMapping("/supplier/{supplierId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'EMPLOYEE')")
    public ResponseEntity<List<ProductResponse>> getBySupplier(
            @PathVariable Long supplierId) {

        return ResponseEntity.ok(
                productService.getBySupplier(supplierId)
        );
    }

    // Get low-stock products
    @GetMapping("/low-stock")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'EMPLOYEE')")
    public ResponseEntity<List<ProductResponse>> getLowStock() {

        return ResponseEntity.ok(
                productService.getLowStockProducts()
        );
    }

    // Get out-of-stock products
    @GetMapping("/out-of-stock")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'EMPLOYEE')")
    public ResponseEntity<List<ProductResponse>> getOutOfStock() {

        return ResponseEntity.ok(
                productService.getOutOfStockProducts()
        );
    }

    // Update product
    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<ProductResponse> update(
            @PathVariable Long id,
            @Valid @RequestBody ProductRequest request) {

        return ResponseEntity.ok(
                productService.update(id, request)
        );
    }

    // Archive product
    @PatchMapping("/{id}/archive")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<Void> archive(
            @PathVariable Long id) {

        productService.archive(id);

        return ResponseEntity.noContent().build();
    }

    // Restore product
    @PatchMapping("/{id}/restore")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<Void> restore(
            @PathVariable Long id) {

        productService.restore(id);

        return ResponseEntity.noContent().build();
    }
}
