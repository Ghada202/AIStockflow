package com.stockflow.service;

import com.stockflow.entity.Product;
import com.stockflow.entity.Category;

import com.stockflow.exception.BusinessException;
import com.stockflow.exception.ResourceNotFoundException;

import com.stockflow.mapper.ProductMapper;

import com.stockflow.repository.ProductRepository;
import com.stockflow.repository.CategoryRepository;
import com.stockflow.repository.SupplierRepository;
import com.stockflow.repository.WarehouseRepository;
import com.stockflow.repository.WarehouseStockRepository;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;

import org.mockito.Mock;
import org.mockito.InjectMocks;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ProductServiceTest {

    @Mock
    private ProductRepository productRepository;

    @Mock
    private CategoryRepository categoryRepository;

    @Mock
    private SupplierRepository supplierRepository;

    @Mock
    private WarehouseRepository warehouseRepository;

    @Mock
    private WarehouseStockRepository warehouseStockRepository;

    @Mock
    private ProductMapper productMapper;

    @Mock
    private NotificationService notificationService;

    @InjectMocks
    private ProductService productService;

    private Product product;

    private Category category;

    private static final Long PRODUCT_ID = 1L;

    // ==========================================
    // INITIALIZATION
    // ==========================================

    @BeforeEach
    void setUp() {

        category = Category.builder()
                .id(1L)
                .name("Electronics")
                .active(true)
                .build();

        product = Product.builder()
                .id(PRODUCT_ID)
                .sku("PRD-001")
                .name("Wireless Mouse")
                .purchasePrice(new BigDecimal("25.000"))
                .sellingPrice(new BigDecimal("39.900"))
                .quantity(20)
                .minStock(5)
                .category(category)
                .active(true)
                .build();
    }

    // ==========================================
    // MOCK PRODUCT LOCK
    // ==========================================

    private void mockProductLock() {

        when(productRepository.findByIdForUpdate(PRODUCT_ID))
                .thenReturn(Optional.of(product));
    }

    // ==========================================
    // MOCK GLOBAL WAREHOUSE QUANTITY
    // ==========================================

    private void mockGlobalQuantity(long quantity) {

        when(warehouseStockRepository
                .sumQuantityByProduct(PRODUCT_ID))
                .thenReturn(quantity);
    }

    // ==========================================
    // VERIFY PRODUCT WAS NOT SAVED
    // ==========================================

    private void verifyProductNotSaved() {

        verify(productRepository, never())
                .save(any(Product.class));

        verify(productRepository, never())
                .saveAndFlush(any(Product.class));
    }

    // ==========================================
    // TEST 1 - PRODUCT NOT FOUND
    // ==========================================

    @Test
    void shouldThrowWhenProductNotFound() {

        when(productRepository.findById(99L))
                .thenReturn(Optional.empty());

        assertThrows(
                ResourceNotFoundException.class,
                () -> productService.getById(99L)
        );
    }

    // ==========================================
    // TEST 2 - REJECT ARCHIVE WITH POSITIVE STOCK
    // ==========================================

    @Test
    void shouldRejectArchiveWhenStockIsPositive() {

        product.setQuantity(20);

        mockProductLock();

        mockGlobalQuantity(20L);

        when(warehouseStockRepository
                .existsByProductIdAndQuantityGreaterThan(
                        PRODUCT_ID,
                        0
                ))
                .thenReturn(true);

        BusinessException exception = assertThrows(
                BusinessException.class,
                () -> productService.archive(PRODUCT_ID)
        );

        assertTrue(
                exception.getMessage().contains(
                        "Cannot archive product"
                )
        );

        assertTrue(product.isActive());

        assertEquals(20, product.getQuantity());

        verifyProductNotSaved();

        verifyNoInteractions(notificationService);
    }

    // ==========================================
    // TEST 3 - ARCHIVE PRODUCT WITH ZERO STOCK
    // ==========================================

    @Test
    void shouldArchiveProductWhenStockIsZero() {

        product.setQuantity(0);

        mockProductLock();

        mockGlobalQuantity(0L);

        when(warehouseStockRepository
                .existsByProductIdAndQuantityGreaterThan(
                        PRODUCT_ID,
                        0
                ))
                .thenReturn(false);

        when(productRepository.saveAndFlush(product))
                .thenReturn(product);

        productService.archive(PRODUCT_ID);

        assertFalse(product.isActive());

        assertEquals(0, product.getQuantity());

        verify(productRepository)
                .saveAndFlush(product);

        verify(notificationService)
                .synchronizeStockAlert(product);

        verify(productMapper)
                .toResponse(product);

        verify(warehouseStockRepository)
                .sumQuantityByProduct(PRODUCT_ID);

        verify(warehouseStockRepository)
                .existsByProductIdAndQuantityGreaterThan(
                        PRODUCT_ID,
                        0
                );
    }

    // ==========================================
    // TEST 4 - CALCULATE STOCK VALUE
    // ==========================================

    @Test
    void shouldCalculateStockValue() {

        BigDecimal expected =
                new BigDecimal("500.000");

        assertEquals(
                0,
                expected.compareTo(
                        product.getStockValue()
                )
        );
    }

    // ==========================================
    // TEST 5 - LOW STOCK
    // ==========================================

    @Test
    void shouldDetectLowStock() {

        product.setQuantity(3);

        assertTrue(product.isLowStock());

        assertFalse(product.isOutOfStock());
    }

    // ==========================================
    // TEST 6 - OUT OF STOCK
    // ==========================================

    @Test
    void shouldDetectOutOfStock() {

        product.setQuantity(0);

        assertTrue(product.isOutOfStock());
    }

    // ==========================================
    // TEST 7 - INCONSISTENT GLOBAL STOCK
    // ==========================================

    @Test
    void shouldRejectArchiveWhenGlobalStockIsInconsistent() {

        product.setQuantity(20);

        mockProductLock();

        // Global quantity = 20
        // Warehouse quantity = 15

        mockGlobalQuantity(15L);

        BusinessException exception = assertThrows(
                BusinessException.class,
                () -> productService.archive(PRODUCT_ID)
        );

        assertTrue(
                exception.getMessage().contains(
                        "Global stock is inconsistent"
                )
        );

        assertTrue(product.isActive());

        assertEquals(20, product.getQuantity());

        verifyProductNotSaved();

        verifyNoInteractions(notificationService);
    }

    // ==========================================
    // TEST 8 - ALREADY ARCHIVED PRODUCT
    // ==========================================

    @Test
    void shouldNotArchiveProductTwice() {

        product.setQuantity(0);

        product.setActive(false);

        mockProductLock();

        productService.archive(PRODUCT_ID);

        assertFalse(product.isActive());

        verifyProductNotSaved();

        verifyNoInteractions(
                warehouseStockRepository,
                notificationService
        );

        verify(productMapper)
                .toResponse(product);
    }

    // ==========================================
    // TEST 9 - ARCHIVE NONEXISTENT PRODUCT
    // ==========================================

    @Test
    void shouldRejectArchiveWhenProductDoesNotExist() {

        when(productRepository.findByIdForUpdate(99L))
                .thenReturn(Optional.empty());

        assertThrows(
                ResourceNotFoundException.class,
                () -> productService.archive(99L)
        );

        verifyProductNotSaved();

        verifyNoInteractions(
                warehouseStockRepository,
                notificationService
        );
    }

    // ==========================================
    // TEST 10 - NEGATIVE WAREHOUSE QUANTITY
    // ==========================================

    @Test
    void shouldRejectNegativeWarehouseQuantity() {

        mockProductLock();

        mockGlobalQuantity(-5L);

        BusinessException exception = assertThrows(
                BusinessException.class,
                () -> productService.archive(PRODUCT_ID)
        );

        assertTrue(
                exception.getMessage().contains(
                        "Global stock cannot be negative"
                )
        );

        assertTrue(product.isActive());

        verifyProductNotSaved();

        verifyNoInteractions(notificationService);
    }

    // ==========================================
    // TEST 11 - GLOBAL STOCK OVERFLOW
    // ==========================================

    @Test
    void shouldRejectGlobalStockOverflow() {

        mockProductLock();

        mockGlobalQuantity(
                (long) Integer.MAX_VALUE + 1L
        );

        BusinessException exception = assertThrows(
                BusinessException.class,
                () -> productService.archive(PRODUCT_ID)
        );

        assertTrue(
                exception.getMessage().contains(
                        "Global stock exceeds maximum supported quantity"
                )
        );

        assertTrue(product.isActive());

        verifyProductNotSaved();

        verifyNoInteractions(notificationService);
    }
}