package com.stockflow.service;

import com.stockflow.dto.movement.StockMovementRequest;
import com.stockflow.dto.movement.StockMovementResponse;

import com.stockflow.entity.User;
import com.stockflow.entity.Warehouse;

import com.stockflow.enums.MovementType;

import com.stockflow.exception.BusinessException;
import com.stockflow.exception.InsufficientStockException;

import com.stockflow.mapper.StockMovementMapper;

import com.stockflow.repository.ProductRepository;
import com.stockflow.repository.StockMovementRepository;
import com.stockflow.repository.StockTransferRepository;
import com.stockflow.repository.UserRepository;
import com.stockflow.repository.WarehouseRepository;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;

import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class StockMovementServiceTest {

    @Mock
    private StockMovementRepository stockMovementRepository;

    @Mock
    private ProductRepository productRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private WarehouseRepository warehouseRepository;

    @Mock
    private StockTransferRepository stockTransferRepository;

    @Mock
    private StockMovementMapper stockMovementMapper;

    @Mock
    private WarehouseStockService warehouseStockService;

    @Mock
    private StockMovementResponse movementResponse;

    @InjectMocks
    private StockMovementService stockMovementService;

    private User user;

    private Warehouse warehouse;

    private static final Long USER_ID = 1L;

    private static final Long PRODUCT_ID = 1L;

    private static final Long WAREHOUSE_ID = 1L;

    // ==========================================
    // INITIALIZATION
    // ==========================================

    @BeforeEach
    void setUp() {

        user = User.builder()
                .id(USER_ID)
                .fullName("StockFlow Admin")
                .email("admin@stockflow.tn")
                .active(true)
                .build();

        warehouse = Warehouse.builder()
                .id(WAREHOUSE_ID)
                .code("WH-001")
                .name("Main Warehouse")
                .active(true)
                .defaultWarehouse(true)
                .build();

        SecurityContextHolder.clearContext();

        SecurityContextHolder.getContext()
                .setAuthentication(
                        new UsernamePasswordAuthenticationToken(
                                user.getEmail(),
                                null,
                                List.of(
                                        new SimpleGrantedAuthority(
                                                "ROLE_ADMIN"
                                        )
                                )
                        )
                );
    }

    // ==========================================
    // CLEAN SECURITY CONTEXT
    // ==========================================

    @AfterEach
    void tearDown() {

        SecurityContextHolder.clearContext();
    }

    // ==========================================
    // MOCK AUTHENTICATED USER
    // ==========================================

    private void mockAuthenticatedUser() {

        when(userRepository.findById(USER_ID))
                .thenReturn(Optional.of(user));
    }

    // ==========================================
    // MOCK DEFAULT WAREHOUSE
    // ==========================================

    private void mockDefaultWarehouse() {

        when(warehouseRepository.findByDefaultWarehouseTrue())
                .thenReturn(Optional.of(warehouse));
    }

    // ==========================================
    // MOCK COMMON DEPENDENCIES
    // ==========================================

    private void mockMovementDependencies() {

        mockAuthenticatedUser();

        mockDefaultWarehouse();
    }

    // ==========================================
    // TEST 1 - STOCK ENTRY
    // ==========================================

    @Test
    void shouldIncreaseStockForEntry() {

        mockMovementDependencies();

        StockMovementRequest request =
                new StockMovementRequest(
                        PRODUCT_ID,
                        MovementType.IN,
                        50,
                        "New delivery"
                );

        when(warehouseStockService.entry(
                WAREHOUSE_ID,
                PRODUCT_ID,
                50,
                "New delivery",
                USER_ID
        )).thenReturn(movementResponse);

        StockMovementResponse response =
                stockMovementService.create(
                        request,
                        USER_ID
                );

        assertNotNull(response);

        assertSame(movementResponse, response);

        verify(warehouseStockService).entry(
                WAREHOUSE_ID,
                PRODUCT_ID,
                50,
                "New delivery",
                USER_ID
        );

        verifyNoMoreInteractions(warehouseStockService);

        verifyNoInteractions(stockMovementRepository);
    }

    // ==========================================
    // TEST 2 - STOCK EXIT
    // ==========================================

    @Test
    void shouldDecreaseStockForExit() {

        mockMovementDependencies();

        StockMovementRequest request =
                new StockMovementRequest(
                        PRODUCT_ID,
                        MovementType.OUT,
                        10,
                        "Customer order"
                );

        when(warehouseStockService.exit(
                WAREHOUSE_ID,
                PRODUCT_ID,
                10,
                "Customer order",
                USER_ID
        )).thenReturn(movementResponse);

        StockMovementResponse response =
                stockMovementService.create(
                        request,
                        USER_ID
                );

        assertNotNull(response);

        assertSame(movementResponse, response);

        verify(warehouseStockService).exit(
                WAREHOUSE_ID,
                PRODUCT_ID,
                10,
                "Customer order",
                USER_ID
        );

        verifyNoMoreInteractions(warehouseStockService);

        verifyNoInteractions(stockMovementRepository);
    }

    // ==========================================
    // TEST 3 - INSUFFICIENT STOCK
    // ==========================================

    @Test
    void shouldRejectInsufficientStock() {

        mockMovementDependencies();

        StockMovementRequest request =
                new StockMovementRequest(
                        PRODUCT_ID,
                        MovementType.OUT,
                        100,
                        "Invalid stock exit"
                );

        when(warehouseStockService.exit(
                WAREHOUSE_ID,
                PRODUCT_ID,
                100,
                "Invalid stock exit",
                USER_ID
        )).thenThrow(InsufficientStockException.class);

        assertThrows(
                InsufficientStockException.class,
                () -> stockMovementService.create(
                        request,
                        USER_ID
                )
        );

        verify(warehouseStockService).exit(
                WAREHOUSE_ID,
                PRODUCT_ID,
                100,
                "Invalid stock exit",
                USER_ID
        );

        verifyNoMoreInteractions(warehouseStockService);

        verifyNoInteractions(stockMovementRepository);
    }

    // ==========================================
    // TEST 4 - PHYSICAL STOCK ADJUSTMENT
    // ==========================================

    @Test
    void shouldAdjustPhysicalStock() {

        mockMovementDependencies();

        StockMovementRequest request =
                new StockMovementRequest(
                        PRODUCT_ID,
                        MovementType.ADJUSTMENT,
                        3,
                        "Physical inventory correction"
                );

        when(warehouseStockService.adjust(
                WAREHOUSE_ID,
                PRODUCT_ID,
                3,
                "Physical inventory correction",
                USER_ID
        )).thenReturn(movementResponse);

        StockMovementResponse response =
                stockMovementService.create(
                        request,
                        USER_ID
                );

        assertNotNull(response);

        assertSame(movementResponse, response);

        verify(warehouseStockService).adjust(
                WAREHOUSE_ID,
                PRODUCT_ID,
                3,
                "Physical inventory correction",
                USER_ID
        );

        verifyNoMoreInteractions(warehouseStockService);

        verifyNoInteractions(stockMovementRepository);
    }

    // ==========================================
    // TEST 5 - ARCHIVED PRODUCT
    // ==========================================

    @Test
    void shouldRejectMovementForArchivedProduct() {

        mockMovementDependencies();

        StockMovementRequest request =
                new StockMovementRequest(
                        PRODUCT_ID,
                        MovementType.IN,
                        10,
                        "Delivery"
                );

        when(warehouseStockService.entry(
                WAREHOUSE_ID,
                PRODUCT_ID,
                10,
                "Delivery",
                USER_ID
        )).thenThrow(
                new BusinessException("Product is archived")
        );

        BusinessException exception =
                assertThrows(
                        BusinessException.class,
                        () -> stockMovementService.create(
                                request,
                                USER_ID
                        )
                );

        assertEquals(
                "Product is archived",
                exception.getMessage()
        );

        verify(warehouseStockService).entry(
                WAREHOUSE_ID,
                PRODUCT_ID,
                10,
                "Delivery",
                USER_ID
        );

        verifyNoInteractions(stockMovementRepository);
    }

    // ==========================================
    // TEST 6 - UNAUTHENTICATED USER
    // ==========================================

    @Test
    void shouldRejectUnauthenticatedUser() {

        SecurityContextHolder.clearContext();

        StockMovementRequest request =
                new StockMovementRequest(
                        PRODUCT_ID,
                        MovementType.IN,
                        10,
                        "Delivery"
                );

        assertThrows(
                AccessDeniedException.class,
                () -> stockMovementService.create(
                        request,
                        USER_ID
                )
        );

        verifyNoInteractions(
                warehouseStockService,
                stockMovementRepository,
                userRepository,
                warehouseRepository
        );
    }

    // ==========================================
    // TEST 7 - USER IDENTITY MISMATCH
    // ==========================================

    @Test
    void shouldRejectUserIdentityMismatch() {

        mockAuthenticatedUser();

        SecurityContextHolder.getContext()
                .setAuthentication(
                        new UsernamePasswordAuthenticationToken(
                                "another@stockflow.tn",
                                null,
                                List.of(
                                        new SimpleGrantedAuthority(
                                                "ROLE_ADMIN"
                                        )
                                )
                        )
                );

        StockMovementRequest request =
                new StockMovementRequest(
                        PRODUCT_ID,
                        MovementType.IN,
                        10,
                        "Delivery"
                );

        assertThrows(
                AccessDeniedException.class,
                () -> stockMovementService.create(
                        request,
                        USER_ID
                )
        );

        verifyNoInteractions(
                warehouseStockService,
                stockMovementRepository,
                warehouseRepository
        );
    }

    // ==========================================
    // TEST 8 - INACTIVE USER
    // ==========================================

    @Test
    void shouldRejectInactiveUser() {

        user.setActive(false);

        mockAuthenticatedUser();

        StockMovementRequest request =
                new StockMovementRequest(
                        PRODUCT_ID,
                        MovementType.IN,
                        10,
                        "Delivery"
                );

        assertThrows(
                AccessDeniedException.class,
                () -> stockMovementService.create(
                        request,
                        USER_ID
                )
        );

        verifyNoInteractions(
                warehouseStockService,
                stockMovementRepository,
                warehouseRepository
        );
    }

    // ==========================================
    // TEST 9 - DEFAULT WAREHOUSE NOT FOUND
    // ==========================================

    @Test
    void shouldRejectMissingDefaultWarehouse() {

        mockAuthenticatedUser();

        when(warehouseRepository.findByDefaultWarehouseTrue())
                .thenReturn(Optional.empty());

        StockMovementRequest request =
                new StockMovementRequest(
                        PRODUCT_ID,
                        MovementType.IN,
                        10,
                        "Delivery"
                );

        assertThrows(
                BusinessException.class,
                () -> stockMovementService.create(
                        request,
                        USER_ID
                )
        );

        verifyNoInteractions(
                warehouseStockService,
                stockMovementRepository
        );
    }

    // ==========================================
    // TEST 10 - INACTIVE DEFAULT WAREHOUSE
    // ==========================================

    @Test
    void shouldRejectInactiveDefaultWarehouse() {

        warehouse.setActive(false);

        mockMovementDependencies();

        StockMovementRequest request =
                new StockMovementRequest(
                        PRODUCT_ID,
                        MovementType.IN,
                        10,
                        "Delivery"
                );

        assertThrows(
                BusinessException.class,
                () -> stockMovementService.create(
                        request,
                        USER_ID
                )
        );

        verifyNoInteractions(
                warehouseStockService,
                stockMovementRepository
        );
    }
}