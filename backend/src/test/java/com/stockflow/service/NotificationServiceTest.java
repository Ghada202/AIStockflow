package com.stockflow.service;

import com.stockflow.entity.Product;
import com.stockflow.entity.Notification;

import com.stockflow.enums.NotificationType;
import com.stockflow.enums.NotificationScope;

import com.stockflow.mapper.NotificationMapper;

import com.stockflow.repository.NotificationRepository;
import com.stockflow.repository.ProductRepository;
import com.stockflow.repository.WarehouseRepository;
import com.stockflow.repository.WarehouseStockRepository;
import com.stockflow.repository.StockTransferRepository;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;

import org.mockito.Mock;
import org.mockito.InjectMocks;
import org.mockito.ArgumentCaptor;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class NotificationServiceTest {

    @Mock
    private NotificationRepository notificationRepository;

    @Mock
    private ProductRepository productRepository;

    @Mock
    private WarehouseRepository warehouseRepository;

    @Mock
    private WarehouseStockRepository warehouseStockRepository;

    @Mock
    private StockTransferRepository stockTransferRepository;

    @Mock
    private NotificationMapper notificationMapper;

    @InjectMocks
    private NotificationService notificationService;

    private Product product;

    private static final Long PRODUCT_ID = 1L;

    // ==========================================
    // INITIALIZATION
    // ==========================================

    @BeforeEach
    void setUp() {

        product = Product.builder()
                .id(PRODUCT_ID)
                .sku("PRD-001")
                .name("Wireless Mouse")
                .quantity(20)
                .minStock(5)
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
    // MOCK GLOBAL NOTIFICATION
    // ==========================================

    private void mockGlobalNotification(
            Optional<Notification> notification
    ) {

        when(notificationRepository
                .findByProductIdAndScopeAndResolvedFalse(
                        PRODUCT_ID,
                        NotificationScope.GLOBAL
                ))
                .thenReturn(notification);
    }

    // ==========================================
    // BUILD EXISTING NOTIFICATION
    // ==========================================

    private Notification buildNotification(
            NotificationType type
    ) {

        return Notification.builder()
                .id(1L)
                .product(product)
                .scope(NotificationScope.GLOBAL)
                .type(type)
                .message("Existing stock alert")
                .resolved(false)
                .build();
    }

    // ==========================================
    // TEST 1 - LOW STOCK
    // ==========================================

    @Test
    void shouldCreateLowStockNotification() {

        product.setQuantity(3);

        mockProductLock();

        mockGlobalNotification(Optional.empty());

        notificationService.synchronizeStockAlert(product);

        ArgumentCaptor<Notification> captor =
                ArgumentCaptor.forClass(Notification.class);

        verify(notificationRepository)
                .saveAndFlush(captor.capture());

        Notification notification = captor.getValue();

        assertEquals(
                NotificationType.LOW_STOCK,
                notification.getType()
        );

        assertEquals(
                NotificationScope.GLOBAL,
                notification.getScope()
        );

        assertEquals(
                PRODUCT_ID,
                notification.getProduct().getId()
        );

        assertFalse(notification.isResolved());

        assertNull(notification.getResolvedAt());

        assertNotNull(notification.getMessage());

        assertFalse(notification.getMessage().isBlank());

        verify(productRepository)
                .findByIdForUpdate(PRODUCT_ID);
    }

    // ==========================================
    // TEST 2 - OUT OF STOCK
    // ==========================================

    @Test
    void shouldCreateOutOfStockNotification() {

        product.setQuantity(0);

        mockProductLock();

        mockGlobalNotification(Optional.empty());

        notificationService.synchronizeStockAlert(product);

        ArgumentCaptor<Notification> captor =
                ArgumentCaptor.forClass(Notification.class);

        verify(notificationRepository)
                .saveAndFlush(captor.capture());

        Notification notification = captor.getValue();

        assertEquals(
                NotificationType.OUT_OF_STOCK,
                notification.getType()
        );

        assertEquals(
                NotificationScope.GLOBAL,
                notification.getScope()
        );

        assertEquals(
                PRODUCT_ID,
                notification.getProduct().getId()
        );

        assertFalse(notification.isResolved());

        assertNull(notification.getResolvedAt());
    }

    // ==========================================
    // TEST 3 - HEALTHY STOCK
    // ==========================================

    @Test
    void shouldNotCreateAlertWhenStockIsHealthy() {

        product.setQuantity(20);

        mockProductLock();

        mockGlobalNotification(Optional.empty());

        notificationService.synchronizeStockAlert(product);

        verify(notificationRepository, never())
                .save(any(Notification.class));

        verify(notificationRepository, never())
                .saveAndFlush(any(Notification.class));
    }

    // ==========================================
    // TEST 4 - AUTOMATIC RESOLUTION
    // ==========================================

    @Test
    void shouldResolveExistingAlertWhenStockRecovers() {

        product.setQuantity(20);

        Notification notification =
                buildNotification(NotificationType.LOW_STOCK);

        mockProductLock();

        mockGlobalNotification(
                Optional.of(notification)
        );

        notificationService.synchronizeStockAlert(product);

        assertTrue(notification.isResolved());

        assertNotNull(notification.getResolvedAt());

        assertEquals(
                NotificationType.LOW_STOCK,
                notification.getType()
        );
    }

    // ==========================================
    // TEST 5 - EXACT MINIMUM STOCK
    // ==========================================

    @Test
    void shouldCreateAlertWhenStockEqualsMinimum() {

        product.setQuantity(5);

        mockProductLock();

        mockGlobalNotification(Optional.empty());

        notificationService.synchronizeStockAlert(product);

        ArgumentCaptor<Notification> captor =
                ArgumentCaptor.forClass(Notification.class);

        verify(notificationRepository)
                .saveAndFlush(captor.capture());

        Notification notification = captor.getValue();

        assertEquals(
                NotificationType.LOW_STOCK,
                notification.getType()
        );

        assertEquals(
                NotificationScope.GLOBAL,
                notification.getScope()
        );

        assertFalse(notification.isResolved());
    }

    // ==========================================
    // TEST 6 - PREVENT DUPLICATE LOW STOCK ALERT
    // ==========================================

    @Test
    void shouldNotDuplicateExistingLowStockNotification() {

        product.setQuantity(3);

        Notification existingNotification =
                buildNotification(NotificationType.LOW_STOCK);

        mockProductLock();

        mockGlobalNotification(
                Optional.of(existingNotification)
        );

        notificationService.synchronizeStockAlert(product);

        assertFalse(existingNotification.isResolved());

        assertEquals(
                NotificationType.LOW_STOCK,
                existingNotification.getType()
        );

        verify(notificationRepository, never())
                .save(argThat(notification ->
                        notification != existingNotification
                ));

        verify(notificationRepository, never())
                .saveAndFlush(argThat(notification ->
                        notification != existingNotification
                ));
    }

    // ==========================================
    // TEST 7 - PREVENT DUPLICATE OUT OF STOCK ALERT
    // ==========================================

    @Test
    void shouldNotDuplicateExistingOutOfStockNotification() {

        product.setQuantity(0);

        Notification existingNotification =
                buildNotification(NotificationType.OUT_OF_STOCK);

        mockProductLock();

        mockGlobalNotification(
                Optional.of(existingNotification)
        );

        notificationService.synchronizeStockAlert(product);

        assertFalse(existingNotification.isResolved());

        assertEquals(
                NotificationType.OUT_OF_STOCK,
                existingNotification.getType()
        );

        verify(notificationRepository, never())
                .save(argThat(notification ->
                        notification != existingNotification
                ));

        verify(notificationRepository, never())
                .saveAndFlush(argThat(notification ->
                        notification != existingNotification
                ));
    }

    // ==========================================
    // TEST 8 - ARCHIVED PRODUCT
    // ==========================================

    @Test
    void shouldResolveAlertsWhenProductIsArchived() {

        product.setQuantity(0);

        product.setActive(false);

        Notification notification =
                buildNotification(NotificationType.OUT_OF_STOCK);

        mockProductLock();

        when(notificationRepository
                .findByProductIdAndResolvedFalse(PRODUCT_ID))
                .thenReturn(List.of(notification));

        notificationService.synchronizeStockAlert(product);

        assertTrue(notification.isResolved());

        assertNotNull(notification.getResolvedAt());

        verify(notificationRepository, never())
                .save(argThat(savedNotification ->
                        savedNotification != notification
                ));
    }
}
