package com.stockflow.service;

import com.stockflow.dto.warehouse.WarehouseStockRequest;
import com.stockflow.dto.warehouse.WarehouseStockResponse;
import com.stockflow.dto.movement.StockMovementResponse;
import com.stockflow.dto.warehouse.WarehouseStockSummaryResponse;
import com.stockflow.entity.Warehouse;
import com.stockflow.entity.WarehouseStock;
import com.stockflow.entity.Product;
import com.stockflow.entity.User;
import com.stockflow.entity.StockMovement;

import com.stockflow.enums.MovementType;

import com.stockflow.exception.BusinessException;
import com.stockflow.exception.DuplicateResourceException;
import com.stockflow.exception.ResourceNotFoundException;
import com.stockflow.exception.InsufficientStockException;

import com.stockflow.mapper.WarehouseStockMapper;
import com.stockflow.mapper.StockMovementMapper;

import com.stockflow.repository.WarehouseRepository;
import com.stockflow.repository.WarehouseStockRepository;
import com.stockflow.repository.ProductRepository;
import com.stockflow.repository.UserRepository;
import com.stockflow.repository.StockMovementRepository;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.validation.annotation.Validated;
import org.springframework.security.access.prepost.PreAuthorize;

import java.math.BigDecimal;
import java.util.List;

@Service
@RequiredArgsConstructor
@Validated
@Transactional(readOnly = true)
public class WarehouseStockService {

    private final WarehouseStockRepository warehouseStockRepository;

    private final WarehouseRepository warehouseRepository;

    private final ProductRepository productRepository;

    private final UserRepository userRepository;

    private final StockMovementRepository stockMovementRepository;

    private final WarehouseStockMapper warehouseStockMapper;

    private final StockMovementMapper stockMovementMapper;

    private final NotificationService notificationService;


    // ==========================================
    // CREATE WAREHOUSE STOCK
    // ==========================================

    @Transactional
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public WarehouseStockResponse create(
            @NotNull @Valid WarehouseStockRequest request
    ) {

        Warehouse warehouse =
                findActiveWarehouseForUpdate(
                        request.warehouseId()
                );

        Product product =
                findActiveProductForUpdate(
                        request.productId()
                );

        boolean exists =
                warehouseStockRepository
                        .existsByWarehouseIdAndProductId(
                                warehouse.getId(),
                                product.getId()
                        );

        if (exists) {

            throw new DuplicateResourceException(
                    "Product already exists in this warehouse"
            );
        }

        WarehouseStock warehouseStock =
                warehouseStockMapper.toEntity(
                        request,
                        warehouse,
                        product
                );

        WarehouseStock savedStock =
                warehouseStockRepository
                        .saveAndFlush(warehouseStock);

        // Initialize the local alert in the same stock transaction.
        notificationService.synchronizeWarehouseStockAlert(savedStock);

        return warehouseStockMapper.toResponse(savedStock);
    }


    // ==========================================
    // UPDATE MINIMUM STOCK
    // ==========================================

    @Transactional
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public WarehouseStockResponse updateMinStock(
            @NotNull @Positive Long warehouseId,
            @NotNull @Positive Long productId,
            @NotNull @PositiveOrZero Integer minStock
    ) {

        findActiveWarehouseForUpdate(warehouseId);

        findActiveProductForUpdate(productId);

        WarehouseStock stock =
                findStockForUpdate(
                        warehouseId,
                        productId
                );

        stock.setMinStock(minStock);

        WarehouseStock savedStock =
                warehouseStockRepository
                        .saveAndFlush(stock);

        // The local alert also depends on the warehouse minimum threshold.
        notificationService.synchronizeWarehouseStockAlert(savedStock);

        return warehouseStockMapper.toResponse(savedStock);
    }


    // ==========================================
    // GET STOCK BY ID
    // ==========================================

    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public WarehouseStockResponse getById(
            @NotNull @Positive Long id
    ) {

        WarehouseStock stock =
                warehouseStockRepository
                        .findDetailsById(id)
                        .orElseThrow(() ->
                                new ResourceNotFoundException(
                                        "Warehouse stock not found: " + id
                                )
                        );

        return warehouseStockMapper.toResponse(stock);
    }


    // ==========================================
    // GET STOCKS BY WAREHOUSE
    // ==========================================

    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public List<WarehouseStockResponse> getByWarehouse(
            @NotNull @Positive Long warehouseId
    ) {

        findActiveWarehouse(warehouseId);

        return warehouseStockRepository
                .findActiveStocksByWarehouse(warehouseId)
                .stream()
                .map(warehouseStockMapper::toResponse)
                .toList();
    }


    // ==========================================
    // GET STOCKS BY PRODUCT
    // ==========================================

    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public List<WarehouseStockResponse> getByProduct(
            @NotNull @Positive Long productId
    ) {

        findActiveProduct(productId);

        return warehouseStockRepository
                .findStocksByProduct(productId)
                .stream()
                .map(warehouseStockMapper::toResponse)
                .toList();
    }


    // ==========================================
    // GET SPECIFIC STOCK
    // ==========================================

    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public WarehouseStockResponse getStock(
            @NotNull @Positive Long warehouseId,
            @NotNull @Positive Long productId
    ) {

        findActiveWarehouse(warehouseId);

        findActiveProduct(productId);

        WarehouseStock stock =
                warehouseStockRepository
                        .findByWarehouseIdAndProductId(
                                warehouseId,
                                productId
                        )
                        .orElseThrow(() ->
                                new ResourceNotFoundException(
                                        "Product not found in this warehouse"
                                )
                        );

        return warehouseStockMapper.toResponse(stock);
    }


    // ==========================================
    // SEARCH PRODUCTS IN WAREHOUSE
    // ==========================================

    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public List<WarehouseStockResponse> search(
            @NotNull @Positive Long warehouseId,
            String keyword
    ) {

        findActiveWarehouse(warehouseId);

        if (keyword == null || keyword.isBlank()) {

            return getByWarehouse(warehouseId);
        }

        String normalizedKeyword = keyword.trim();

        if (normalizedKeyword.length() > 150) {

            throw new BusinessException(
                    "Search keyword is too long"
            );
        }

        return warehouseStockRepository
                .searchWarehouseStocks(
                        warehouseId,
                        normalizedKeyword
                )
                .stream()
                .map(warehouseStockMapper::toResponse)
                .toList();
    }


    // ==========================================
    // LOW STOCKS
    // ==========================================

    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public List<WarehouseStockResponse> getLowStocks() {

        return warehouseStockRepository
                .findLowStocks()
                .stream()
                .map(warehouseStockMapper::toResponse)
                .toList();
    }


    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public List<WarehouseStockResponse> getLowStocksByWarehouse(
            @NotNull @Positive Long warehouseId
    ) {

        findActiveWarehouse(warehouseId);

        return warehouseStockRepository
                .findLowStocksByWarehouse(warehouseId)
                .stream()
                .map(warehouseStockMapper::toResponse)
                .toList();
    }


    // ==========================================
    // OUT OF STOCK
    // ==========================================

    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public List<WarehouseStockResponse> getOutOfStocks() {

        return warehouseStockRepository
                .findOutOfStocks()
                .stream()
                .map(warehouseStockMapper::toResponse)
                .toList();
    }


    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public List<WarehouseStockResponse> getOutOfStocksByWarehouse(
            @NotNull @Positive Long warehouseId
    ) {

        findActiveWarehouse(warehouseId);

        return warehouseStockRepository
                .findOutOfStocksByWarehouse(warehouseId)
                .stream()
                .map(warehouseStockMapper::toResponse)
                .toList();
    }


    // ==========================================
    // GLOBAL PRODUCT QUANTITY
    // ==========================================

    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'EMPLOYEE')")
    public long getGlobalQuantity(
            @NotNull @Positive Long productId
    ) {

        findActiveProduct(productId);

        return warehouseStockRepository
                .sumQuantityByProduct(productId);
    }


    // ==========================================
    // TOTAL WAREHOUSE QUANTITY
    // ==========================================

    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'EMPLOYEE')")
    public long getWarehouseQuantity(
            @NotNull @Positive Long warehouseId
    ) {

        findActiveWarehouse(warehouseId);

        return warehouseStockRepository
                .sumQuantityByWarehouse(warehouseId);
    }


    // ==========================================
    // GLOBAL TOTAL QUANTITY
    // ==========================================

    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public long getTotalQuantity() {

        return warehouseStockRepository
                .sumTotalQuantity();
    }


    // ==========================================
    // WAREHOUSE STOCK VALUE
    // ==========================================

    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public BigDecimal getWarehouseStockValue(
            @NotNull @Positive Long warehouseId
    ) {

        findActiveWarehouse(warehouseId);

        return warehouseStockRepository
                .calculateWarehouseStockValue(
                        warehouseId
                );
    }


    // ==========================================
    // GLOBAL STOCK VALUE
    // ==========================================

    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public BigDecimal getGlobalStockValue() {

        return warehouseStockRepository
                .calculateGlobalStockValue();
    }


    // ==========================================
    // STOCK ENTRY
    // ==========================================

    @Transactional
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'EMPLOYEE')")
    public StockMovementResponse entry(
            @NotNull @Positive Long warehouseId,
            @NotNull @Positive Long productId,
            @NotNull @Positive Integer quantity,
            @Size(max = 1000) String reason,
            @NotNull @Positive Long userId
    ) {

        return executeMovement(
                warehouseId,
                productId,
                MovementType.IN,
                quantity,
                reason,
                userId
        );
    }


    // ==========================================
    // STOCK EXIT
    // ==========================================

    @Transactional
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'EMPLOYEE')")
    public StockMovementResponse exit(
            @NotNull @Positive Long warehouseId,
            @NotNull @Positive Long productId,
            @NotNull @Positive Integer quantity,
            @Size(max = 1000) String reason,
            @NotNull @Positive Long userId
    ) {

        return executeMovement(
                warehouseId,
                productId,
                MovementType.OUT,
                quantity,
                reason,
                userId
        );
    }


    // ==========================================
    // STOCK ADJUSTMENT
    // ==========================================

    @Transactional
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public StockMovementResponse adjust(
            @NotNull @Positive Long warehouseId,
            @NotNull @Positive Long productId,
            @NotNull @PositiveOrZero Integer targetQuantity,
            @NotBlank @Size(max = 1000) String reason,
            @NotNull @Positive Long userId
    ) {

        return executeMovement(
                warehouseId,
                productId,
                MovementType.ADJUSTMENT,
                targetQuantity,
                reason,
                userId
        );
    }


    // ==========================================
    // EXECUTE STOCK MOVEMENT
    // ==========================================

    private StockMovementResponse executeMovement(
            Long warehouseId,
            Long productId,
            MovementType type,
            Integer quantity,
            String reason,
            Long userId
    ) {

        // 1. Validate movement parameters

        validateMovementParameters(
                type,
                quantity,
                reason
        );


        // 2. Retrieve active user

        User user = findActiveUser(userId);


        // 3. Lock warehouse

        Warehouse warehouse =
                findActiveWarehouseForUpdate(
                        warehouseId
                );


        // 4. Lock product

        Product product =
                findActiveProductForUpdate(
                        productId
                );


        // 5. Lock or create warehouse stock

        WarehouseStock stock =
                warehouseStockRepository
                        .findStockForUpdate(
                                warehouseId,
                                productId
                        )
                        .orElse(null);

        if (stock == null) {

            if (type == MovementType.OUT) {

                throw new InsufficientStockException(
                        "Product has no stock in this warehouse"
                );
            }

            stock = createEmptyStock(
                    warehouse,
                    product
            );
        }


        // 6. Read previous local quantity

        int previousQuantity = stock.getQuantity();


        // 7. Calculate new local quantity

        int newQuantity = calculateNewQuantity(
                previousQuantity,
                quantity,
                type
        );


        // 8. Calculate actual movement quantity

        int movementQuantity;

        if (type == MovementType.ADJUSTMENT) {

            movementQuantity = Math.abs(
                    newQuantity - previousQuantity
            );

            if (movementQuantity == 0) {

                throw new BusinessException(
                        "Adjustment does not change stock quantity"
                );
            }

        } else {

            movementQuantity = quantity;
        }


        // 9. Update local warehouse stock

        stock.setQuantity(newQuantity);

        warehouseStockRepository.saveAndFlush(stock);


        // 10. Synchronize global product quantity

        synchronizeLockedProduct(product);


        // 11. Create immutable movement history

        StockMovement movement =
                StockMovement.builder()

                        .product(product)

                        .user(user)

                        .warehouse(warehouse)

                        .type(type)

                        .quantity(movementQuantity)

                        .previousQuantity(previousQuantity)

                        .newQuantity(newQuantity)

                        .reason(normalizeReason(reason))

                        .build();

        StockMovement savedMovement =
                stockMovementRepository
                        .saveAndFlush(movement);


        // 12. Synchronize both global and local notifications.
        // Warehouse and product locks are already held; all writes
        // participate in the same transaction as the stock movement.

        notificationService.synchronizeStockAlert(product);
        notificationService.synchronizeWarehouseStockAlert(stock);


        // 13. Return movement response

        return stockMovementMapper.toResponse(
                savedMovement
        );
    }


    // ==========================================
    // SYNCHRONIZE GLOBAL PRODUCT STOCK
    // ==========================================

    @Transactional
    @PreAuthorize("hasRole('ADMIN')")
    public long synchronizeGlobalStock(
            @NotNull @Positive Long productId
    ) {

        Product product =
                findActiveProductForUpdate(productId);

        long globalQuantity =
                synchronizeLockedProduct(product);

        notificationService.synchronizeStockAlert(product);

        return globalQuantity;
    }


    // ==========================================
    // INTERNAL GLOBAL SYNCHRONIZATION
    // ==========================================

    private long synchronizeLockedProduct(
            Product product
    ) {

        Long totalQuantity =
                warehouseStockRepository
                        .sumQuantityByProduct(
                                product.getId()
                        );

        long globalQuantity =
                totalQuantity == null
                        ? 0L
                        : totalQuantity;

        if (globalQuantity < 0) {

            throw new BusinessException(
                    "Global stock cannot be negative"
            );
        }

        if (globalQuantity > Integer.MAX_VALUE) {

            throw new BusinessException(
                    "Global stock exceeds maximum allowed quantity"
            );
        }

        product.setQuantity(
                Math.toIntExact(globalQuantity)
        );

        productRepository.saveAndFlush(product);

        return globalQuantity;
    }


    // ==========================================
    // CREATE EMPTY WAREHOUSE STOCK
    // ==========================================

    private WarehouseStock createEmptyStock(
            Warehouse warehouse,
            Product product
    ) {

        WarehouseStock stock =
                WarehouseStock.builder()

                        .warehouse(warehouse)

                        .product(product)

                        .quantity(0)

                        .minStock(product.getMinStock())

                        .build();

        return warehouseStockRepository
                .saveAndFlush(stock);
    }


    // ==========================================
    // CALCULATE NEW QUANTITY
    // ==========================================

    private int calculateNewQuantity(
            int previousQuantity,
            int requestedQuantity,
            MovementType type
    ) {

        return switch (type) {

            case IN -> {

                long result =
                        (long) previousQuantity
                                + requestedQuantity;

                if (result > Integer.MAX_VALUE) {

                    throw new BusinessException(
                            "Warehouse stock exceeds maximum quantity"
                    );
                }

                yield (int) result;
            }

            case OUT -> {

                if (requestedQuantity > previousQuantity) {

                    throw new InsufficientStockException(
                            "Insufficient stock. Available: "
                                    + previousQuantity
                                    + ", requested: "
                                    + requestedQuantity
                    );
                }

                yield previousQuantity - requestedQuantity;
            }

            case ADJUSTMENT -> requestedQuantity;
        };
    }


    // ==========================================
    // VALIDATE MOVEMENT PARAMETERS
    // ==========================================

    private void validateMovementParameters(
            MovementType type,
            Integer quantity,
            String reason
    ) {

        if (type == null) {

            throw new BusinessException(
                    "Movement type is required"
            );
        }

        if (quantity == null) {

            throw new BusinessException(
                    "Movement quantity is required"
            );
        }

        if (type == MovementType.ADJUSTMENT) {

            if (quantity < 0) {

                throw new BusinessException(
                        "Adjustment quantity cannot be negative"
                );
            }

            if (reason == null || reason.isBlank()) {

                throw new BusinessException(
                        "Adjustment reason is required"
                );
            }

        } else {

            if (quantity <= 0) {

                throw new BusinessException(
                        "Movement quantity must be positive"
                );
            }
        }

        if (reason != null && reason.length() > 1000) {

            throw new BusinessException(
                    "Movement reason is too long"
            );
        }
    }


    // ==========================================
    // FIND ACTIVE WAREHOUSE
    // ==========================================

    private Warehouse findActiveWarehouse(Long id) {

        Warehouse warehouse =
                warehouseRepository
                        .findById(id)
                        .orElseThrow(() ->
                                new ResourceNotFoundException(
                                        "Warehouse not found: " + id
                                )
                        );

        validateWarehouse(warehouse);

        return warehouse;
    }


    // ==========================================
    // LOCK ACTIVE WAREHOUSE
    // ==========================================

    private Warehouse findActiveWarehouseForUpdate(
            Long id
    ) {

        Warehouse warehouse =
                warehouseRepository
                        .findByIdForUpdate(id)
                        .orElseThrow(() ->
                                new ResourceNotFoundException(
                                        "Warehouse not found: " + id
                                )
                        );

        validateWarehouse(warehouse);

        return warehouse;
    }


    // ==========================================
    // FIND ACTIVE PRODUCT
    // ==========================================

    private Product findActiveProduct(Long id) {

        Product product =
                productRepository
                        .findById(id)
                        .orElseThrow(() ->
                                new ResourceNotFoundException(
                                        "Product not found: " + id
                                )
                        );

        validateProduct(product);

        return product;
    }


    // ==========================================
    // LOCK ACTIVE PRODUCT
    // ==========================================

    private Product findActiveProductForUpdate(
            Long id
    ) {

        Product product =
                productRepository
                        .findByIdForUpdate(id)
                        .orElseThrow(() ->
                                new ResourceNotFoundException(
                                        "Product not found: " + id
                                )
                        );

        validateProduct(product);

        return product;
    }


    // ==========================================
    // LOCK WAREHOUSE STOCK
    // ==========================================

    private WarehouseStock findStockForUpdate(
            Long warehouseId,
            Long productId
    ) {

        return warehouseStockRepository
                .findStockForUpdate(
                        warehouseId,
                        productId
                )
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Warehouse stock not found"
                        )
                );
    }


    // ==========================================
    // FIND ACTIVE USER
    // ==========================================

    private User findActiveUser(Long userId) {

        User user =
                userRepository
                        .findById(userId)
                        .orElseThrow(() ->
                                new ResourceNotFoundException(
                                        "User not found: " + userId
                                )
                        );

        if (!user.isActive()) {

            throw new BusinessException(
                    "User account is inactive"
            );
        }

        return user;
    }


    // ==========================================
    // VALIDATE WAREHOUSE
    // ==========================================

    private void validateWarehouse(
            Warehouse warehouse
    ) {

        if (!warehouse.isActive()) {

            throw new BusinessException(
                    "Warehouse is archived: "
                            + warehouse.getCode()
            );
        }
    }


    // ==========================================
    // VALIDATE PRODUCT
    // ==========================================

    private void validateProduct(
            Product product
    ) {

        if (!product.isActive()) {

            throw new BusinessException(
                    "Product is archived: "
                            + product.getSku()
            );
        }
    }


    // ==========================================
    // NORMALIZE REASON
    // ==========================================

    private String normalizeReason(String reason) {

        if (reason == null || reason.isBlank()) {

            return null;
        }

        return reason.trim();
    }
    // ==========================================
// EMPLOYEE SAFE WAREHOUSE INVENTORY
// ==========================================

    @PreAuthorize(
            "hasAnyRole('ADMIN', 'MANAGER', 'EMPLOYEE')"
    )
    public List<WarehouseStockSummaryResponse>
    getWarehouseStockSummaries(Long warehouseId) {

        return getByWarehouse(warehouseId)
                .stream()
                .map(WarehouseStockSummaryResponse::from)
                .toList();
    }

// ==========================================
// EMPLOYEE SAFE PRODUCT INVENTORY
// ==========================================

    @PreAuthorize(
            "hasAnyRole('ADMIN', 'MANAGER', 'EMPLOYEE')"
    )
    public List<WarehouseStockSummaryResponse>
    getProductStockSummaries(Long productId) {

        return getByProduct(productId)
                .stream()
                .map(WarehouseStockSummaryResponse::from)
                .toList();
    }

// ==========================================
// EMPLOYEE SAFE STOCK SEARCH
// ==========================================

    @PreAuthorize(
            "hasAnyRole('ADMIN', 'MANAGER', 'EMPLOYEE')"
    )
    public List<WarehouseStockSummaryResponse>
    searchStockSummaries(Long warehouseId, String keyword) {

        return search(warehouseId, keyword)
                .stream()
                .map(WarehouseStockSummaryResponse::from)
                .toList();
    }
}
