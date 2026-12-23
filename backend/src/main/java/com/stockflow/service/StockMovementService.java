package com.stockflow.service;

import com.stockflow.dto.movement.StockMovementRequest;
import com.stockflow.dto.movement.StockMovementResponse;

import com.stockflow.entity.StockMovement;
import com.stockflow.entity.Warehouse;
import com.stockflow.entity.User;

import com.stockflow.enums.MovementType;

import com.stockflow.exception.BusinessException;
import com.stockflow.exception.ResourceNotFoundException;

import com.stockflow.mapper.StockMovementMapper;

import com.stockflow.repository.StockMovementRepository;
import com.stockflow.repository.WarehouseRepository;
import com.stockflow.repository.ProductRepository;
import com.stockflow.repository.UserRepository;
import com.stockflow.repository.StockTransferRepository;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

import lombok.RequiredArgsConstructor;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;

import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.validation.annotation.Validated;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
@Service
@RequiredArgsConstructor
@Validated
@Transactional(readOnly = true)
public class StockMovementService {

    private final StockMovementRepository stockMovementRepository;

    private final WarehouseRepository warehouseRepository;

    private final ProductRepository productRepository;

    private final UserRepository userRepository;

    private final StockTransferRepository stockTransferRepository;

    private final StockMovementMapper stockMovementMapper;

    private final WarehouseStockService warehouseStockService;

    private static final ZoneId TUNISIA_ZONE =
            ZoneId.of("Africa/Tunis");

    private static final int DEFAULT_PAGE_SIZE = 20;

    private static final int MAX_PAGE_SIZE = 100;


    // ==========================================
    // CREATE STOCK MOVEMENT
    // ==========================================

    @Transactional(isolation = Isolation.READ_COMMITTED)
    @PreAuthorize("""
        hasAnyRole('ADMIN', 'MANAGER', 'EMPLOYEE')
        and (
            #request.type().name() != 'ADJUSTMENT'
            or hasAnyRole('ADMIN', 'MANAGER')
        )
        """)
    public StockMovementResponse create(
            @NotNull @Valid StockMovementRequest request,
            @NotNull @Positive Long userId
    ) {

        // 1. Verify authenticated user identity

        validateAuthenticatedUser(userId);

        // 2. Validate movement request

        validateMovementRequest(request);

        // 3. Resolve warehouse ID

        Long warehouseId =
                resolveWarehouseId(
                        request.warehouseId()
                );

        // 4. Delegate stock operation

        return switch (request.type()) {

            case IN -> warehouseStockService.entry(
                    warehouseId,
                    request.productId(),
                    request.quantity(),
                    request.reason(),
                    userId
            );

            case OUT -> warehouseStockService.exit(
                    warehouseId,
                    request.productId(),
                    request.quantity(),
                    request.reason(),
                    userId
            );

            case ADJUSTMENT -> warehouseStockService.adjust(
                    warehouseId,
                    request.productId(),
                    request.quantity(),
                    request.reason(),
                    userId
            );
        };
    }


    // ==========================================
    // GET ALL MOVEMENTS
    // ==========================================

    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'EMPLOYEE')")
    public Page<StockMovementResponse> getAll(
            Pageable pageable
    ) {

        return stockMovementRepository
                .findAll(normalizePageable(pageable))
                .map(stockMovementMapper::toResponse);
    }


    // ==========================================
    // GET MOVEMENT BY ID
    // ==========================================

    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'EMPLOYEE')")
    public StockMovementResponse getById(
            @NotNull @Positive Long id
    ) {

        StockMovement movement =
                stockMovementRepository
                        .findById(id)
                        .orElseThrow(() ->
                                new ResourceNotFoundException(
                                        "Stock movement not found: " + id
                                )
                        );

        return stockMovementMapper.toResponse(
                movement
        );
    }


    // ==========================================
    // GET MOVEMENTS BY PRODUCT
    // ==========================================

    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'EMPLOYEE')")
    public Page<StockMovementResponse> getByProduct(
            @NotNull @Positive Long productId,
            Pageable pageable
    ) {

        validateProductExists(productId);

        return stockMovementRepository
                .findByProductId(
                        productId,
                        normalizePageable(pageable)
                )
                .map(stockMovementMapper::toResponse);
    }


    // ==========================================
    // GET MOVEMENTS BY TYPE
    // ==========================================

    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'EMPLOYEE')")
    public Page<StockMovementResponse> getByType(
            @NotNull MovementType type,
            Pageable pageable
    ) {

        return stockMovementRepository
                .findByType(
                        type,
                        normalizePageable(pageable)
                )
                .map(stockMovementMapper::toResponse);
    }


    // ==========================================
    // GET MOVEMENTS BY USER
    // ==========================================

    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public Page<StockMovementResponse> getByUser(
            @NotNull @Positive Long userId,
            Pageable pageable
    ) {

        if (!userRepository.existsById(userId)) {

            throw new ResourceNotFoundException(
                    "User not found: " + userId
            );
        }

        return stockMovementRepository
                .findByUserId(
                        userId,
                        normalizePageable(pageable)
                )
                .map(stockMovementMapper::toResponse);
    }


    // ==========================================
    // GET MOVEMENTS BY WAREHOUSE
    // ==========================================

    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'EMPLOYEE')")
    public Page<StockMovementResponse> getByWarehouse(
            @NotNull @Positive Long warehouseId,
            Pageable pageable
    ) {

        validateWarehouseExists(warehouseId);

        return stockMovementRepository
                .findByWarehouseId(
                        warehouseId,
                        normalizePageable(pageable)
                )
                .map(stockMovementMapper::toResponse);
    }


    // ==========================================
    // GET MOVEMENTS BY TRANSFER
    // ==========================================

    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public Page<StockMovementResponse> getByTransfer(
            @NotNull @Positive Long transferId,
            Pageable pageable
    ) {

        if (!stockTransferRepository.existsById(transferId)) {

            throw new ResourceNotFoundException(
                    "Transfer not found: " + transferId
            );
        }

        return stockMovementRepository
                .findByTransferId(
                        transferId,
                        normalizePageable(pageable)
                )
                .map(stockMovementMapper::toResponse);
    }


    // ==========================================
    // GET MOVEMENTS BY WAREHOUSE AND PRODUCT
    // ==========================================

    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'EMPLOYEE')")
    public Page<StockMovementResponse> getByWarehouseAndProduct(
            @NotNull @Positive Long warehouseId,
            @NotNull @Positive Long productId,
            Pageable pageable
    ) {

        validateWarehouseExists(warehouseId);

        validateProductExists(productId);

        return stockMovementRepository
                .findByWarehouseIdAndProductId(
                        warehouseId,
                        productId,
                        normalizePageable(pageable)
                )
                .map(stockMovementMapper::toResponse);
    }


    // ==========================================
    // GET MOVEMENTS BY WAREHOUSE AND TYPE
    // ==========================================

    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'EMPLOYEE')")
    public Page<StockMovementResponse> getByWarehouseAndType(
            @NotNull @Positive Long warehouseId,
            @NotNull MovementType type,
            Pageable pageable
    ) {

        validateWarehouseExists(warehouseId);

        return stockMovementRepository
                .findByWarehouseIdAndType(
                        warehouseId,
                        type,
                        normalizePageable(pageable)
                )
                .map(stockMovementMapper::toResponse);
    }


    // ==========================================
    // GET EXTERNAL MOVEMENTS
    // ==========================================

    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public Page<StockMovementResponse> getExternalMovements(
            Pageable pageable
    ) {

        return stockMovementRepository
                .findByTransferIsNull(
                        normalizePageable(pageable)
                )
                .map(stockMovementMapper::toResponse);
    }


    // ==========================================
    // GET LEGACY MOVEMENTS
    // ==========================================

    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public Page<StockMovementResponse> getLegacyMovements(
            Pageable pageable
    ) {

        return stockMovementRepository
                .findLegacyMovements(
                        normalizePageable(pageable)
                )
                .map(stockMovementMapper::toResponse);
    }


    // ==========================================
    // GET MOVEMENTS BY PERIOD
    // ==========================================

    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'EMPLOYEE')")
    public Page<StockMovementResponse> getByPeriod(
            @NotNull Instant startDate,
            @NotNull Instant endDate,
            Pageable pageable
    ) {

        validatePeriod(startDate, endDate);

        return stockMovementRepository
                .findByCreatedAtGreaterThanEqualAndCreatedAtLessThan(
                        startDate,
                        endDate,
                        normalizePageable(pageable)
                )
                .map(stockMovementMapper::toResponse);
    }


    // ==========================================
    // GET TODAY MOVEMENTS
    // ==========================================

    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'EMPLOYEE')")
    public Page<StockMovementResponse> getTodayMovements(
            Pageable pageable
    ) {

        LocalDate today =
                LocalDate.now(TUNISIA_ZONE);

        Instant startDate =
                today.atStartOfDay(TUNISIA_ZONE)
                        .toInstant();

        Instant endDate =
                today.plusDays(1)
                        .atStartOfDay(TUNISIA_ZONE)
                        .toInstant();

        return getByPeriod(
                startDate,
                endDate,
                pageable
        );
    }


    // ==========================================
    // COUNT ALL MOVEMENTS
    // ==========================================

    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'EMPLOYEE')")
    public long count() {

        return stockMovementRepository.count();
    }

    // Compatibility with the existing StockMovementController
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'EMPLOYEE')")
    public long countMovements() {
        return count();
    }


    // ==========================================
    // COUNT MOVEMENTS BY WAREHOUSE
    // ==========================================

    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'EMPLOYEE')")
    public long countByWarehouse(
            @NotNull @Positive Long warehouseId
    ) {

        validateWarehouseExists(warehouseId);

        return stockMovementRepository
                .countByWarehouseId(warehouseId);
    }


    // ==========================================
    // COUNT MOVEMENTS BY TYPE
    // ==========================================

    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'EMPLOYEE')")
    public long countByType(
            @NotNull MovementType type
    ) {

        return stockMovementRepository
                .countByType(type);
    }


    // ==========================================
    // COUNT MOVEMENTS BY TRANSFER
    // ==========================================

    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public long countByTransfer(
            @NotNull @Positive Long transferId
    ) {

        if (!stockTransferRepository.existsById(transferId)) {

            throw new ResourceNotFoundException(
                    "Transfer not found: " + transferId
            );
        }

        return stockMovementRepository
                .countByTransferId(transferId);
    }


    // ==========================================
    // SUM EXTERNAL MOVEMENTS
    // ==========================================

    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public long sumExternalMovements(
            @NotNull MovementType type,
            @NotNull Instant startDate,
            @NotNull Instant endDate
    ) {

        validatePeriod(startDate, endDate);

        Long result =
                stockMovementRepository
                        .sumExternalMovements(
                                type,
                                startDate,
                                endDate
                        );

        return result == null ? 0L : result;
    }


    // ==========================================
    // SUM MOVEMENTS BY WAREHOUSE
    // ==========================================

    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public long sumMovementsByWarehouse(
            @NotNull @Positive Long warehouseId,
            @NotNull MovementType type,
            @NotNull Instant startDate,
            @NotNull Instant endDate
    ) {

        validateWarehouseExists(warehouseId);

        validatePeriod(startDate, endDate);

        Long result =
                stockMovementRepository
                        .sumMovementsByWarehouse(
                                warehouseId,
                                type,
                                startDate,
                                endDate
                        );

        return result == null ? 0L : result;
    }


    // ==========================================
    // RESOLVE WAREHOUSE ID
    // ==========================================

    private Long resolveWarehouseId(
            Long requestedWarehouseId
    ) {

        // V5 request with explicit warehouse

        if (requestedWarehouseId != null) {

            if (requestedWarehouseId <= 0) {

                throw new BusinessException(
                        "Warehouse ID must be positive"
                );
            }

            return requestedWarehouseId;
        }

        // Legacy request without warehouse ID

        Warehouse defaultWarehouse =
                warehouseRepository
                        .findByDefaultWarehouseTrue()
                        .orElseThrow(() ->
                                new BusinessException(
                                        "No default warehouse configured"
                                )
                        );

        if (!defaultWarehouse.isActive()) {

            throw new BusinessException(
                    "Default warehouse is inactive"
            );
        }

        return defaultWarehouse.getId();
    }


    // ==========================================
    // VALIDATE AUTHENTICATED USER
    // ==========================================

    private void validateAuthenticatedUser(
            Long userId
    ) {

        Authentication authentication =
                SecurityContextHolder
                        .getContext()
                        .getAuthentication();

        if (authentication == null
                || !authentication.isAuthenticated()) {

            throw new AccessDeniedException(
                    "Authentication is required"
            );
        }

        User user =
                userRepository
                        .findById(userId)
                        .orElseThrow(() ->
                                new AccessDeniedException(
                                        "Authenticated user not found"
                                )
                        );

        if (!user.isActive()) {

            throw new AccessDeniedException(
                    "User account is inactive"
            );
        }

        if (!user.getEmail().equalsIgnoreCase(
                authentication.getName()
        )) {

            throw new AccessDeniedException(
                    "User identity does not match authenticated account"
            );
        }
    }


    // ==========================================
    // VALIDATE MOVEMENT REQUEST
    // ==========================================

    private void validateMovementRequest(
            StockMovementRequest request
    ) {

        if (request == null) {

            throw new BusinessException(
                    "Movement request is required"
            );
        }

        if (request.productId() == null
                || request.productId() <= 0) {

            throw new BusinessException(
                    "Valid product ID is required"
            );
        }

        if (request.type() == null) {

            throw new BusinessException(
                    "Movement type is required"
            );
        }

        if (request.quantity() == null) {

            throw new BusinessException(
                    "Movement quantity is required"
            );
        }

        if (request.type() == MovementType.ADJUSTMENT) {

            if (request.quantity() < 0) {

                throw new BusinessException(
                        "Adjustment quantity cannot be negative"
                );
            }

            if (request.reason() == null
                    || request.reason().isBlank()) {

                throw new BusinessException(
                        "Adjustment reason is required"
                );
            }

        } else {

            if (request.quantity() <= 0) {

                throw new BusinessException(
                        "Movement quantity must be positive"
                );
            }
        }

        if (request.reason() != null
                && request.reason().length() > 1000) {

            throw new BusinessException(
                    "Movement reason is too long"
            );
        }
    }


    // ==========================================
    // VALIDATE WAREHOUSE EXISTS
    // ==========================================

    private void validateWarehouseExists(
            Long warehouseId
    ) {

        if (!warehouseRepository.existsById(warehouseId)) {

            throw new ResourceNotFoundException(
                    "Warehouse not found: " + warehouseId
            );
        }
    }


    // ==========================================
    // VALIDATE PRODUCT EXISTS
    // ==========================================

    private void validateProductExists(
            Long productId
    ) {

        if (!productRepository.existsById(productId)) {

            throw new ResourceNotFoundException(
                    "Product not found: " + productId
            );
        }
    }


    // ==========================================
    // VALIDATE DATE PERIOD
    // ==========================================

    private void validatePeriod(
            Instant startDate,
            Instant endDate
    ) {

        if (startDate == null || endDate == null) {

            throw new BusinessException(
                    "Start date and end date are required"
            );
        }

        if (!startDate.isBefore(endDate)) {

            throw new BusinessException(
                    "Start date must be before end date"
            );
        }
    }


    // ==========================================
    // NORMALIZE PAGINATION
    // ==========================================

    private Pageable normalizePageable(
            Pageable pageable
    ) {

        Sort defaultSort = Sort.by(
                Sort.Order.desc("createdAt"),
                Sort.Order.desc("id")
        );

        if (pageable == null || pageable.isUnpaged()) {

            return PageRequest.of(
                    0,
                    DEFAULT_PAGE_SIZE,
                    defaultSort
            );
        }

        int page = Math.max(
                0,
                pageable.getPageNumber()
        );

        int size = Math.min(
                MAX_PAGE_SIZE,
                Math.max(1, pageable.getPageSize())
        );

        return PageRequest.of(
                page,
                size,
                defaultSort
        );
    }
}
