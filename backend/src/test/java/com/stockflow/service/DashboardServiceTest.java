package com.stockflow.service;

import com.stockflow.dto.dashboard.DashboardResponse;
import com.stockflow.enums.MovementType;
import com.stockflow.repository.*;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;

import org.mockito.Mock;
import org.mockito.InjectMocks;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.Instant;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import static org.mockito.ArgumentMatchers.*;

@ExtendWith(MockitoExtension.class)
class DashboardServiceTest {

    @Mock
    private ProductRepository productRepository;

    @Mock
    private CategoryRepository categoryRepository;

    @Mock
    private SupplierRepository supplierRepository;

    @Mock
    private StockMovementRepository stockMovementRepository;

    @Mock
    private NotificationRepository notificationRepository;

    @Mock
    private WarehouseRepository warehouseRepository;

    @Mock
    private WarehouseStockRepository warehouseStockRepository;

    @Mock
    private StockTransferRepository stockTransferRepository;

    @InjectMocks
    private DashboardService dashboardService;

    @Test
    void shouldReturnDashboardStatistics() {

        // PRODUCTS

        when(productRepository.countByActiveTrue())
                .thenReturn(10L);

        // CATEGORIES

        when(categoryRepository.countByActiveTrue())
                .thenReturn(3L);

        // SUPPLIERS

        when(supplierRepository.countByActiveTrue())
                .thenReturn(2L);

        // TOTAL STOCK QUANTITY

        when(warehouseStockRepository.dashboardTotalUnits())
                .thenReturn(150L);

        // TOTAL STOCK VALUE

        when(warehouseStockRepository.dashboardTotalStockValue())
                .thenReturn(new BigDecimal("5000.000"));

        // AVAILABLE PRODUCTS

        when(productRepository.countGlobalAvailableProducts())
                .thenReturn(8L);

        // LOW STOCK PRODUCTS

        when(productRepository.countGlobalLowStockProducts())
                .thenReturn(3L);

        // OUT OF STOCK PRODUCTS

        when(productRepository.countGlobalOutOfStockProducts())
                .thenReturn(2L);

        // TOTAL MOVEMENTS

        when(stockMovementRepository.count())
                .thenReturn(50L);

        // UNRESOLVED NOTIFICATIONS

        when(notificationRepository.countByResolvedFalse())
                .thenReturn(5L);

        // TODAY ENTRIES

        when(stockMovementRepository.sumExternalMovements(
                eq(MovementType.IN),
                any(Instant.class),
                any(Instant.class)
        )).thenReturn(20L);

        // TODAY EXITS

        when(stockMovementRepository.sumExternalMovements(
                eq(MovementType.OUT),
                any(Instant.class),
                any(Instant.class)
        )).thenReturn(8L);

        // EXECUTE SERVICE

        DashboardResponse result =
                dashboardService.getDashboard();

        // VERIFY RESPONSE

        assertNotNull(result);

        assertEquals(10L, result.totalProducts());

        assertEquals(3L, result.totalCategories());

        assertEquals(2L, result.totalSuppliers());

        assertEquals(150L, result.totalUnits());

        assertNotNull(result.totalStockValue());

        assertEquals(
                0,
                new BigDecimal("5000.000")
                        .compareTo(result.totalStockValue()),
                "Incorrect total stock value"
        );

        assertEquals(8L, result.availableProducts());

        assertEquals(3L, result.lowStockProducts());

        assertEquals(2L, result.outOfStockProducts());

        assertEquals(50L, result.totalMovements());

        assertEquals(20L, result.todayEntries());

        assertEquals(8L, result.todayExits());

        assertEquals(5L, result.unresolvedNotifications());

        // VERIFY REPOSITORIES

        verify(productRepository)
                .countByActiveTrue();

        verify(categoryRepository)
                .countByActiveTrue();

        verify(supplierRepository)
                .countByActiveTrue();

        verify(warehouseStockRepository)
                .dashboardTotalUnits();

        verify(warehouseStockRepository)
                .dashboardTotalStockValue();

        verify(productRepository)
                .countGlobalAvailableProducts();

        verify(productRepository)
                .countGlobalLowStockProducts();

        verify(productRepository)
                .countGlobalOutOfStockProducts();

        verify(stockMovementRepository)
                .count();

        verify(notificationRepository)
                .countByResolvedFalse();

        verify(stockMovementRepository)
                .sumExternalMovements(
                        eq(MovementType.IN),
                        any(Instant.class),
                        any(Instant.class)
                );

        verify(stockMovementRepository)
                .sumExternalMovements(
                        eq(MovementType.OUT),
                        any(Instant.class),
                        any(Instant.class)
                );
    }
}