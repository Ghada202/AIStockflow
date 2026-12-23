package org.example.stock.service;

import org.example.stock.dto.product.ProductRequest;
import org.example.stock.dto.product.ProductResponse;
import org.example.stock.entity.Product;
import org.example.stock.entity.Category;
import org.example.stock.entity.Supplier;

import org.example.stock.exception.BusinessException;
import org.example.stock.exception.DuplicateResourceException;
import org.example.stock.exception.ResourceNotFoundException;

import org.example.stock.mapper.ProductMapper;

import org.example.stock.repository.ProductRepository;
import org.example.stock.repository.CategoryRepository;
import org.example.stock.repository.SupplierRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ProductService {

    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;
    private final SupplierRepository supplierRepository;
    private final ProductMapper productMapper;
    private final NotificationService notificationService;

    // Create product
    @Transactional
    public ProductResponse create(ProductRequest request) {

        String sku = request.sku().trim();
        String barcode = normalizeBarcode(request.barcode());

        validateSku(sku, null);
        validateBarcode(barcode, null);

        Category category = findActiveCategory(
                request.categoryId()
        );

        Supplier supplier = findActiveSupplier(
                request.supplierId()
        );

        Product product = new Product();

        applyRequest(product, request, category, supplier);

        product.setQuantity(0);
        product.setActive(true);

        Product savedProduct = productRepository.save(product);

        notificationService.synchronizeStockAlert(savedProduct);

        return productMapper.toResponse(savedProduct);
    }

    // Get all products
    public List<ProductResponse> getAll() {

        return productRepository.findAll()
                .stream()
                .map(productMapper::toResponse)
                .toList();
    }

    // Get active products
    public List<ProductResponse> getActiveProducts() {

        return productRepository.findByActiveTrue()
                .stream()
                .map(productMapper::toResponse)
                .toList();
    }

    // Get product by ID
    public ProductResponse getById(Long id) {

        return productMapper.toResponse(findProduct(id));
    }

    // Get product by SKU
    public ProductResponse getBySku(String sku) {

        Product product = productRepository
                .findBySku(sku.trim())
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Product not found with SKU: " + sku
                        )
                );

        return productMapper.toResponse(product);
    }

    // Search products by name
    public List<ProductResponse> search(String name) {

        return productRepository
                .findByNameContainingIgnoreCaseAndActiveTrue(
                        name.trim()
                )
                .stream()
                .map(productMapper::toResponse)
                .toList();
    }

    // Get products by category
    public List<ProductResponse> getByCategory(Long categoryId) {

        return productRepository
                .findByCategory_IdAndActiveTrue(categoryId)
                .stream()
                .map(productMapper::toResponse)
                .toList();
    }

    // Get products by supplier
    public List<ProductResponse> getBySupplier(Long supplierId) {

        return productRepository
                .findBySupplier_IdAndActiveTrue(supplierId)
                .stream()
                .map(productMapper::toResponse)
                .toList();
    }

    // Get low-stock products
    public List<ProductResponse> getLowStockProducts() {

        return productRepository.findLowStockProducts()
                .stream()
                .map(productMapper::toResponse)
                .toList();
    }

    // Get out-of-stock products
    public List<ProductResponse> getOutOfStockProducts() {

        return productRepository
                .findByActiveTrueAndQuantity(0)
                .stream()
                .map(productMapper::toResponse)
                .toList();
    }

    // Update product
    @Transactional
    public ProductResponse update(
            Long id,
            ProductRequest request) {

        Product product = findProductForUpdate(id);

        if (!product.isActive()) {
            throw new BusinessException(
                    "Cannot update an archived product"
            );
        }

        validateSku(request.sku().trim(), id);

        validateBarcode(
                normalizeBarcode(request.barcode()), id
        );

        Category category = findActiveCategory(
                request.categoryId()
        );

        Supplier supplier = findActiveSupplier(
                request.supplierId()
        );

        applyRequest(product, request, category, supplier);

        Product updatedProduct = productRepository.save(product);

        notificationService.synchronizeStockAlert(updatedProduct);

        return productMapper.toResponse(updatedProduct);
    }

    // Archive product
    @Transactional
    public void archive(Long id) {

        Product product = findProductForUpdate(id);

        if (!product.isActive()) {
            return;
        }

        if (product.getQuantity() > 0) {
            throw new BusinessException(
                    "Cannot archive a product with remaining stock"
            );
        }

        product.setActive(false);

        productRepository.save(product);

        notificationService.synchronizeStockAlert(product);
    }

    // Restore product
    @Transactional
    public ProductResponse restore(Long id) {

        Product product = findProductForUpdate(id);

        findActiveCategory(product.getCategory().getId());

        if (product.getSupplier() != null) {
            findActiveSupplier(
                    product.getSupplier().getId()
            );
        }

        product.setActive(true);

        Product restoredProduct = productRepository.save(product);

        notificationService.synchronizeStockAlert(restoredProduct);

        return productMapper.toResponse(restoredProduct);
    }

    // Count active products
    public long countActiveProducts() {

        return productRepository.countByActiveTrue();
    }

    // Apply request fields without modifying stock
    private void applyRequest(
            Product product,
            ProductRequest request,
            Category category,
            Supplier supplier) {

        product.setSku(request.sku().trim());
        product.setName(request.name().trim());
        product.setDescription(request.description());

        product.setPurchasePrice(request.purchasePrice());
        product.setSellingPrice(request.sellingPrice());

        product.setMinStock(request.minStock());

        product.setCategory(category);
        product.setSupplier(supplier);

        product.setBarcode(
                normalizeBarcode(request.barcode())
        );

        product.setImageUrl(request.imageUrl());
    }

    // Find product
    private Product findProduct(Long id) {

        return productRepository.findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Product not found with ID: " + id
                        )
                );
    }

    // Find and lock product
    private Product findProductForUpdate(Long id) {

        return productRepository.findByIdForUpdate(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Product not found with ID: " + id
                        )
                );
    }

    // Find active category
    private Category findActiveCategory(Long id) {

        Category category = categoryRepository.findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Category not found with ID: " + id
                        )
                );

        if (!category.isActive()) {
            throw new BusinessException(
                    "Cannot assign an archived category"
            );
        }

        return category;
    }

    // Find active supplier (optional)
    private Supplier findActiveSupplier(Long id) {

        if (id == null) {
            return null;
        }

        Supplier supplier = supplierRepository.findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Supplier not found with ID: " + id
                        )
                );

        if (!supplier.isActive()) {
            throw new BusinessException(
                    "Cannot assign an archived supplier"
            );
        }

        return supplier;
    }

    // Verify SKU uniqueness
    private void validateSku(String sku, Long id) {

        boolean exists = id == null
                ? productRepository.existsBySku(sku)
                : productRepository.existsBySkuAndIdNot(sku, id);

        if (exists) {
            throw new DuplicateResourceException(
                    "Product SKU already exists: " + sku
            );
        }
    }

    // Verify barcode uniqueness
    private void validateBarcode(String barcode, Long id) {

        if (barcode == null) {
            return;
        }

        boolean exists = id == null
                ? productRepository.existsByBarcode(barcode)
                : productRepository.existsByBarcodeAndIdNot(
                barcode, id
        );

        if (exists) {
            throw new DuplicateResourceException(
                    "Product barcode already exists: " + barcode
            );
        }
    }

    // Convert empty barcode to null
    private String normalizeBarcode(String barcode) {

        return barcode == null || barcode.isBlank()
                ? null
                : barcode.trim();
    }
}