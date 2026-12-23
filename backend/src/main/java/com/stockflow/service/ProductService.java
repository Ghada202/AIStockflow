package com.stockflow.service;
import com.stockflow.dto.product.ProductRequest;
import com.stockflow.dto.product.ProductResponse;

import com.stockflow.entity.Product;
import com.stockflow.entity.Category;
import com.stockflow.entity.Supplier;
import com.stockflow.entity.Warehouse;
import com.stockflow.entity.WarehouseStock;

import com.stockflow.exception.BusinessException;
import com.stockflow.exception.DuplicateResourceException;
import com.stockflow.exception.ResourceNotFoundException;

import com.stockflow.mapper.ProductMapper;

import com.stockflow.repository.ProductRepository;
import com.stockflow.repository.CategoryRepository;
import com.stockflow.repository.SupplierRepository;
import com.stockflow.repository.WarehouseRepository;
import com.stockflow.repository.WarehouseStockRepository;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

import lombok.RequiredArgsConstructor;

import org.springframework.security.access.prepost.PreAuthorize;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.validation.annotation.Validated;

import java.math.BigDecimal;
import java.util.List;
import java.util.Locale;

@Service
@RequiredArgsConstructor
@Validated
@Transactional(readOnly = true)
public class ProductService {

    private final ProductRepository productRepository;

    private final CategoryRepository categoryRepository;

    private final SupplierRepository supplierRepository;

    private final WarehouseRepository warehouseRepository;

    private final WarehouseStockRepository warehouseStockRepository;

    private final ProductMapper productMapper;

    private final NotificationService notificationService;


    // ==========================================
    // CREATE PRODUCT
    // ==========================================

    @Transactional(isolation = Isolation.READ_COMMITTED)
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ProductResponse create(
            @NotNull @Valid ProductRequest request
    ) {

        validateProductRequest(request);

        String sku = normalizeSku(request.sku());

        String barcode = normalizeBarcode(
                request.barcode()
        );

        // Lock default warehouse before creating stock

        Warehouse defaultWarehouse =
                findDefaultWarehouseForUpdate();

        // Check uniqueness

        validateUniqueSku(sku, null);

        validateUniqueBarcode(barcode, null);

        // Resolve category and supplier

        Category category =
                findActiveCategory(request.categoryId());

        Supplier supplier =
                findActiveSupplier(request.supplierId());

        // Create product with zero global stock

        Product product = Product.builder()

                .sku(sku)

                .name(request.name().trim())

                .description(
                        normalizeOptionalText(
                                request.description()
                        )
                )

                .purchasePrice(request.purchasePrice())

                .sellingPrice(request.sellingPrice())

                .quantity(0)

                .minStock(request.minStock())

                .category(category)

                .supplier(supplier)

                .barcode(barcode)

                .imageUrl(
                        normalizeOptionalText(
                                request.imageUrl()
                        )
                )

                .active(true)

                .build();

        Product savedProduct =
                productRepository.saveAndFlush(product);

        // Associate product with the default warehouse

        WarehouseStock warehouseStock =
                WarehouseStock.builder()

                        .warehouse(defaultWarehouse)

                        .product(savedProduct)

                        .quantity(0)

                        .minStock(savedProduct.getMinStock())

                        .build();

        warehouseStockRepository.saveAndFlush(
                warehouseStock
        );

        // Synchronize initial global stock

        synchronizeGlobalStockInternal(savedProduct);

        // Generate initial stock alert

        notificationService.synchronizeStockAlert(
                savedProduct
        );

        return productMapper.toResponse(savedProduct);
    }


    // ==========================================
    // UPDATE PRODUCT
    // ==========================================

    @Transactional(isolation = Isolation.READ_COMMITTED)
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ProductResponse update(
            @NotNull @Positive Long id,
            @NotNull @Valid ProductRequest request
    ) {

        validateProductRequest(request);

        // Lock product

        Product product = findProductForUpdate(id);

        if (!product.isActive()) {

            throw new BusinessException(
                    "Archived products cannot be updated"
            );
        }

        // Normalize unique identifiers

        String sku = normalizeSku(request.sku());

        String barcode =
                normalizeBarcode(request.barcode());

        validateUniqueSku(sku, id);

        validateUniqueBarcode(barcode, id);

        // Resolve category and supplier

        Category category =
                findActiveCategory(request.categoryId());

        Supplier supplier =
                findActiveSupplier(request.supplierId());

        // Update product metadata

        product.setSku(sku);

        product.setName(request.name().trim());

        product.setDescription(
                normalizeOptionalText(
                        request.description()
                )
        );

        product.setPurchasePrice(
                request.purchasePrice()
        );

        product.setSellingPrice(
                request.sellingPrice()
        );

        product.setMinStock(
                request.minStock()
        );

        product.setCategory(category);

        product.setSupplier(supplier);

        product.setBarcode(barcode);

        product.setImageUrl(
                normalizeOptionalText(
                        request.imageUrl()
                )
        );

        // Never change stock directly from ProductRequest

        verifyGlobalStockConsistency(product);

        Product updatedProduct =
                productRepository.saveAndFlush(product);

        // Refresh global notification after threshold update

        notificationService.synchronizeStockAlert(
                updatedProduct
        );

        return productMapper.toResponse(
                updatedProduct
        );
    }


    // ==========================================
    // GET ALL PRODUCTS
    // ==========================================

    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'EMPLOYEE')")
    public List<ProductResponse> getAll() {

        return productRepository
                .findAllByOrderByNameAsc()
                .stream()
                .map(productMapper::toResponse)
                .toList();
    }


    // ==========================================
    // GET ACTIVE PRODUCTS
    // ==========================================

    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'EMPLOYEE')")
    public List<ProductResponse> getActiveProducts() {

        return productRepository
                .findByActiveTrueOrderByNameAsc()
                .stream()
                .map(productMapper::toResponse)
                .toList();
    }


    // ==========================================
    // GET ARCHIVED PRODUCTS
    // ==========================================

    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public List<ProductResponse> getArchivedProducts() {

        return productRepository
                .findByActiveFalseOrderByNameAsc()
                .stream()
                .map(productMapper::toResponse)
                .toList();
    }


    // ==========================================
    // GET PRODUCT BY ID
    // ==========================================

    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'EMPLOYEE')")
    public ProductResponse getById(
            @NotNull @Positive Long id
    ) {

        Product product = findProduct(id);

        return productMapper.toResponse(product);
    }


    // ==========================================
    // GET PRODUCT BY SKU
    // ==========================================

    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'EMPLOYEE')")
    public ProductResponse getBySku(String sku) {

        String normalizedSku = normalizeSku(sku);

        Product product =
                productRepository
                        .findBySkuIgnoreCase(normalizedSku)
                        .orElseThrow(() ->
                                new ResourceNotFoundException(
                                        "Product not found with SKU: "
                                                + normalizedSku
                                )
                        );

        return productMapper.toResponse(product);
    }


    // ==========================================
    // GET PRODUCT BY BARCODE
    // ==========================================

    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'EMPLOYEE')")
    public ProductResponse getByBarcode(
            String barcode
    ) {

        String normalizedBarcode =
                normalizeBarcode(barcode);

        if (normalizedBarcode == null) {

            throw new BusinessException(
                    "Barcode is required"
            );
        }

        Product product =
                productRepository
                        .findByBarcodeAndActiveTrue(
                                normalizedBarcode
                        )
                        .orElseThrow(() ->
                                new ResourceNotFoundException(
                                        "Active product not found with barcode: "
                                                + normalizedBarcode
                                )
                        );

        return productMapper.toResponse(product);
    }


    // ==========================================
    // SEARCH PRODUCTS
    // ==========================================

    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'EMPLOYEE')")
    public List<ProductResponse> search(
            String keyword
    ) {

        if (keyword == null || keyword.isBlank()) {

            return getActiveProducts();
        }

        String normalizedKeyword = keyword.trim();

        if (normalizedKeyword.length() > 150) {

            throw new BusinessException(
                    "Search keyword is too long"
            );
        }

        return productRepository
                .searchActiveProducts(normalizedKeyword)
                .stream()
                .map(productMapper::toResponse)
                .toList();
    }


    // ==========================================
    // GET PRODUCTS BY CATEGORY
    // ==========================================

    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'EMPLOYEE')")
    public List<ProductResponse> getByCategory(
            @NotNull @Positive Long categoryId
    ) {

        if (!categoryRepository.existsById(categoryId)) {

            throw new ResourceNotFoundException(
                    "Category not found: " + categoryId
            );
        }

        return productRepository
                .findByCategoryIdAndActiveTrue(categoryId)
                .stream()
                .map(productMapper::toResponse)
                .toList();
    }


    // ==========================================
    // GET PRODUCTS BY SUPPLIER
    // ==========================================

    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'EMPLOYEE')")
    public List<ProductResponse> getBySupplier(
            @NotNull @Positive Long supplierId
    ) {

        if (!supplierRepository.existsById(supplierId)) {

            throw new ResourceNotFoundException(
                    "Supplier not found: " + supplierId
            );
        }

        return productRepository
                .findBySupplierIdAndActiveTrue(supplierId)
                .stream()
                .map(productMapper::toResponse)
                .toList();
    }


    // ==========================================
    // GET LOW STOCK PRODUCTS
    // ==========================================

    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'EMPLOYEE')")
    public List<ProductResponse> getLowStockProducts() {

        return productRepository
                .findGlobalLowStockProducts()
                .stream()
                .map(productMapper::toResponse)
                .toList();
    }


    // ==========================================
    // GET OUT OF STOCK PRODUCTS
    // ==========================================

    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'EMPLOYEE')")
    public List<ProductResponse> getOutOfStockProducts() {

        return productRepository
                .findGlobalOutOfStockProducts()
                .stream()
                .map(productMapper::toResponse)
                .toList();
    }


    // ==========================================
    // ARCHIVE PRODUCT
    // ==========================================

    @Transactional(isolation = Isolation.READ_COMMITTED)
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ProductResponse archive(
            @NotNull @Positive Long id
    ) {

        Product product = findProductForUpdate(id);

        // Idempotent archive operation

        if (!product.isActive()) {

            return productMapper.toResponse(product);
        }

        // Verify global stock consistency

        verifyGlobalStockConsistency(product);

        // Verify all local warehouse stocks

        boolean hasWarehouseStock =
                warehouseStockRepository
                        .existsByProductIdAndQuantityGreaterThan(
                                id,
                                0
                        );

        if (hasWarehouseStock) {

            throw new BusinessException(
                    "Cannot archive product while stock exists "
                            + "in one or more warehouses"
            );
        }

        if (product.getQuantity() != 0) {

            throw new BusinessException(
                    "Cannot archive product with non-zero global stock"
            );
        }

        // Preserve warehouse associations and history

        product.setActive(false);

        Product archivedProduct =
                productRepository.saveAndFlush(product);

        // Resolve active stock notifications

        notificationService.synchronizeStockAlert(
                archivedProduct
        );

        return productMapper.toResponse(
                archivedProduct
        );
    }


    // ==========================================
    // RESTORE PRODUCT
    // ==========================================

    @Transactional(isolation = Isolation.READ_COMMITTED)
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ProductResponse restore(
            @NotNull @Positive Long id
    ) {

        // Maintain warehouse -> product lock order

        Warehouse defaultWarehouse =
                findDefaultWarehouseForUpdate();

        Product product = findProductForUpdate(id);

        if (product.isActive()) {

            return productMapper.toResponse(product);
        }

        // Validate related entities

        if (!product.getCategory().isActive()) {

            throw new BusinessException(
                    "Cannot restore product with archived category"
            );
        }

        if (product.getSupplier() != null
                && !product.getSupplier().isActive()) {

            throw new BusinessException(
                    "Cannot restore product with archived supplier"
            );
        }

        verifyGlobalStockConsistency(product);

        if (product.getQuantity() != 0) {

            throw new BusinessException(
                    "Archived product has inconsistent stock"
            );
        }

        // Ensure default warehouse association exists

        boolean exists =
                warehouseStockRepository
                        .existsByWarehouseIdAndProductId(
                                defaultWarehouse.getId(),
                                product.getId()
                        );

        if (!exists) {

            WarehouseStock warehouseStock =
                    WarehouseStock.builder()

                            .warehouse(defaultWarehouse)

                            .product(product)

                            .quantity(0)

                            .minStock(product.getMinStock())

                            .build();

            warehouseStockRepository.saveAndFlush(
                    warehouseStock
            );
        }

        // Restore product

        product.setActive(true);

        Product restoredProduct =
                productRepository.saveAndFlush(product);

        notificationService.synchronizeStockAlert(
                restoredProduct
        );

        return productMapper.toResponse(
                restoredProduct
        );
    }


    // ==========================================
    // SYNCHRONIZE GLOBAL STOCK
    // ==========================================

    @Transactional(isolation = Isolation.READ_COMMITTED)
    @PreAuthorize("hasRole('ADMIN')")
    public ProductResponse synchronizeGlobalStock(
            @NotNull @Positive Long productId
    ) {

        Product product =
                findProductForUpdate(productId);

        synchronizeGlobalStockInternal(product);

        Product synchronizedProduct =
                productRepository.saveAndFlush(product);

        notificationService.synchronizeStockAlert(
                synchronizedProduct
        );

        return productMapper.toResponse(
                synchronizedProduct
        );
    }


    // ==========================================
    // INTERNAL GLOBAL STOCK SYNCHRONIZATION
    // ==========================================

    private void synchronizeGlobalStockInternal(
            Product product
    ) {

        long totalQuantity =
                calculateGlobalQuantity(product.getId());

        if (!product.isActive() && totalQuantity > 0) {

            throw new BusinessException(
                    "Archived product cannot contain warehouse stock"
            );
        }

        product.setQuantity((int) totalQuantity);
    }


    // ==========================================
    // VERIFY GLOBAL STOCK CONSISTENCY
    // ==========================================

    private void verifyGlobalStockConsistency(
            Product product
    ) {

        long warehouseQuantity =
                calculateGlobalQuantity(product.getId());

        if (warehouseQuantity != product.getQuantity()) {

            throw new BusinessException(
                    "Global stock is inconsistent for product: "
                            + product.getSku()
                            + ". Global quantity: "
                            + product.getQuantity()
                            + ", warehouse quantity: "
                            + warehouseQuantity
            );
        }
    }


    // ==========================================
    // CALCULATE GLOBAL QUANTITY
    // ==========================================

    private long calculateGlobalQuantity(
            Long productId
    ) {

        Long result =
                warehouseStockRepository
                        .sumQuantityByProduct(productId);

        long totalQuantity =
                result == null ? 0L : result;

        if (totalQuantity < 0) {

            throw new BusinessException(
                    "Global stock cannot be negative"
            );
        }

        if (totalQuantity > Integer.MAX_VALUE) {

            throw new BusinessException(
                    "Global stock exceeds maximum supported quantity"
            );
        }

        return totalQuantity;
    }


    // ==========================================
    // COUNT PRODUCTS
    // ==========================================

    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'EMPLOYEE')")
    public long count() {

        return productRepository.count();
    }


    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'EMPLOYEE')")
    public long countActiveProducts() {

        return productRepository.countByActiveTrue();
    }


    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public long countArchivedProducts() {

        return productRepository.countByActiveFalse();
    }


    // ==========================================
    // FIND PRODUCT
    // ==========================================

    private Product findProduct(Long id) {

        return productRepository
                .findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Product not found: " + id
                        )
                );
    }


    // ==========================================
    // FIND PRODUCT WITH PESSIMISTIC LOCK
    // ==========================================

    private Product findProductForUpdate(Long id) {

        return productRepository
                .findByIdForUpdate(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Product not found: " + id
                        )
                );
    }


    // ==========================================
    // FIND DEFAULT WAREHOUSE WITH LOCK
    // ==========================================

    private Warehouse findDefaultWarehouseForUpdate() {

        Warehouse warehouse =
                warehouseRepository
                        .findDefaultForUpdate()
                        .orElseThrow(() ->
                                new BusinessException(
                                        "No active default warehouse configured"
                                )
                        );

        if (!warehouse.isActive()
                || !warehouse.isDefaultWarehouse()) {

            throw new BusinessException(
                    "Default warehouse is not available"
            );
        }

        return warehouse;
    }


    // ==========================================
    // FIND ACTIVE CATEGORY
    // ==========================================

    private Category findActiveCategory(
            Long categoryId
    ) {

        if (categoryId == null) {

            throw new BusinessException(
                    "Category is required"
            );
        }

        Category category =
                categoryRepository
                        .findById(categoryId)
                        .orElseThrow(() ->
                                new ResourceNotFoundException(
                                        "Category not found: "
                                                + categoryId
                                )
                        );

        if (!category.isActive()) {

            throw new BusinessException(
                    "Category is archived"
            );
        }

        return category;
    }


    // ==========================================
    // FIND ACTIVE SUPPLIER
    // ==========================================

    private Supplier findActiveSupplier(
            Long supplierId
    ) {

        // Supplier is optional

        if (supplierId == null) {

            return null;
        }

        Supplier supplier =
                supplierRepository
                        .findById(supplierId)
                        .orElseThrow(() ->
                                new ResourceNotFoundException(
                                        "Supplier not found: "
                                                + supplierId
                                )
                        );

        if (!supplier.isActive()) {

            throw new BusinessException(
                    "Supplier is archived"
            );
        }

        return supplier;
    }


    // ==========================================
    // VALIDATE UNIQUE SKU
    // ==========================================

    private void validateUniqueSku(
            String sku,
            Long excludedProductId
    ) {

        boolean exists;

        if (excludedProductId == null) {

            exists =
                    productRepository
                            .existsBySkuIgnoreCase(sku);

        } else {

            exists =
                    productRepository
                            .existsBySkuIgnoreCaseAndIdNot(
                                    sku,
                                    excludedProductId
                            );
        }

        if (exists) {

            throw new DuplicateResourceException(
                    "Product SKU already exists: " + sku
            );
        }
    }


    // ==========================================
    // VALIDATE UNIQUE BARCODE
    // ==========================================

    private void validateUniqueBarcode(
            String barcode,
            Long excludedProductId
    ) {

        if (barcode == null) {

            return;
        }

        boolean exists;

        if (excludedProductId == null) {

            exists =
                    productRepository
                            .existsByBarcode(barcode);

        } else {

            exists =
                    productRepository
                            .existsByBarcodeAndIdNot(
                                    barcode,
                                    excludedProductId
                            );
        }

        if (exists) {

            throw new DuplicateResourceException(
                    "Product barcode already exists: "
                            + barcode
            );
        }
    }


    // ==========================================
    // VALIDATE PRODUCT REQUEST
    // ==========================================

    private void validateProductRequest(
            ProductRequest request
    ) {

        if (request == null) {

            throw new BusinessException(
                    "Product request is required"
            );
        }

        if (request.name() == null
                || request.name().isBlank()) {

            throw new BusinessException(
                    "Product name is required"
            );
        }

        if (request.name().trim().length() > 150) {

            throw new BusinessException(
                    "Product name is too long"
            );
        }

        normalizeSku(request.sku());

        normalizeBarcode(request.barcode());

        validatePrice(
                request.purchasePrice(),
                "Purchase price"
        );

        validatePrice(
                request.sellingPrice(),
                "Selling price"
        );

        if (request.minStock() == null
                || request.minStock() < 0) {

            throw new BusinessException(
                    "Minimum stock must be zero or positive"
            );
        }

        if (request.categoryId() == null
                || request.categoryId() <= 0) {

            throw new BusinessException(
                    "Valid category ID is required"
            );
        }

        if (request.supplierId() != null
                && request.supplierId() <= 0) {

            throw new BusinessException(
                    "Supplier ID must be positive"
            );
        }
    }


    // ==========================================
    // VALIDATE PRICE
    // ==========================================

    private void validatePrice(
            BigDecimal price,
            String fieldName
    ) {

        if (price == null) {

            throw new BusinessException(
                    fieldName + " is required"
            );
        }

        if (price.signum() < 0) {

            throw new BusinessException(
                    fieldName + " cannot be negative"
            );
        }

        if (price.scale() > 3) {

            throw new BusinessException(
                    fieldName
                            + " cannot contain more than 3 decimals"
            );
        }

        BigDecimal maximum =
                new BigDecimal("999999999999.999");

        if (price.compareTo(maximum) > 0) {

            throw new BusinessException(
                    fieldName + " exceeds maximum value"
            );
        }
    }


    // ==========================================
    // NORMALIZE SKU
    // ==========================================

    private String normalizeSku(String sku) {

        if (sku == null || sku.isBlank()) {

            throw new BusinessException(
                    "Product SKU is required"
            );
        }

        String normalizedSku =
                sku.trim().toUpperCase(Locale.ROOT);

        if (normalizedSku.length() > 100) {

            throw new BusinessException(
                    "Product SKU is too long"
            );
        }

        return normalizedSku;
    }


    // ==========================================
    // NORMALIZE BARCODE
    // ==========================================

    private String normalizeBarcode(String barcode) {

        if (barcode == null || barcode.isBlank()) {

            return null;
        }

        String normalizedBarcode = barcode.trim();

        if (normalizedBarcode.length() > 100) {

            throw new BusinessException(
                    "Product barcode is too long"
            );
        }

        // Preserve leading zeros and barcode case

        return normalizedBarcode;
    }


    // ==========================================
    // NORMALIZE OPTIONAL TEXT
    // ==========================================

    private String normalizeOptionalText(
            String value
    ) {

        if (value == null || value.isBlank()) {

            return null;
        }

        return value.trim();
    }
}
