package com.stockflow.service;

import com.stockflow.dto.warehouse.WarehouseRequest;
import com.stockflow.dto.warehouse.WarehouseResponse;
import com.stockflow.dto.warehouse.WarehouseDashboardResponse;

import com.stockflow.entity.Warehouse;

import com.stockflow.enums.MovementType;
import com.stockflow.enums.TransferStatus;

import com.stockflow.exception.BusinessException;
import com.stockflow.exception.DuplicateResourceException;
import com.stockflow.exception.ResourceNotFoundException;

import com.stockflow.mapper.WarehouseMapper;

import com.stockflow.repository.WarehouseRepository;
import com.stockflow.repository.WarehouseStockRepository;
import com.stockflow.repository.StockTransferRepository;
import com.stockflow.repository.StockMovementRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.validation.annotation.Validated;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;

import java.util.List;
import java.util.Locale;

@Service
@RequiredArgsConstructor
@Validated
@Transactional(readOnly = true)
public class WarehouseService {

    private final WarehouseRepository warehouseRepository;

    private final WarehouseStockRepository warehouseStockRepository;

    private final StockTransferRepository stockTransferRepository;

    private final StockMovementRepository stockMovementRepository;

    private final WarehouseMapper warehouseMapper;

    private static final ZoneId TUNISIA_ZONE =
            ZoneId.of("Africa/Tunis");


    // ==========================================
    // CREATE WAREHOUSE
    // ==========================================

    @Transactional
    public WarehouseResponse create(
            @NotNull @Valid WarehouseRequest request
    ) {

        String code = normalizeCode(request.code());

        if (warehouseRepository.existsByCodeIgnoreCase(code)) {

            throw new DuplicateResourceException(
                    "Warehouse code already exists: " + code
            );
        }

        Warehouse warehouse =
                warehouseMapper.toEntity(request);

        Warehouse savedWarehouse =
                warehouseRepository.saveAndFlush(warehouse);

        return warehouseMapper.toResponse(
                savedWarehouse,
                0L,
                0L,
                BigDecimal.ZERO
        );
    }


    // ==========================================
    // UPDATE WAREHOUSE
    // ==========================================

    @Transactional
    public WarehouseResponse update(
            @NotNull @Positive Long id,
            @NotNull @Valid WarehouseRequest request
    ) {

        Warehouse warehouse =
                findWarehouseForUpdate(id);

        validateActiveWarehouse(warehouse);

        String code = normalizeCode(request.code());

        if (warehouseRepository
                .existsByCodeIgnoreCaseAndIdNot(code, id)) {

            throw new DuplicateResourceException(
                    "Warehouse code already exists: " + code
            );
        }

        warehouseMapper.updateEntity(
                warehouse,
                request
        );

        Warehouse updatedWarehouse =
                warehouseRepository.saveAndFlush(warehouse);

        return buildResponse(updatedWarehouse);
    }


    // ==========================================
    // GET ALL WAREHOUSES
    // ==========================================

    public List<WarehouseResponse> getAll() {

        return warehouseRepository
                .findAllByOrderByNameAsc()
                .stream()
                .map(this::buildResponse)
                .toList();
    }


    // ==========================================
    // GET ACTIVE WAREHOUSES
    // ==========================================

    public List<WarehouseResponse> getActiveWarehouses() {

        return warehouseRepository
                .findByActiveTrueOrderByNameAsc()
                .stream()
                .map(this::buildResponse)
                .toList();
    }


    // ==========================================
    // GET ARCHIVED WAREHOUSES
    // ==========================================

    public List<WarehouseResponse> getArchivedWarehouses() {

        return warehouseRepository
                .findByActiveFalseOrderByNameAsc()
                .stream()
                .map(this::buildResponse)
                .toList();
    }


    // ==========================================
    // GET WAREHOUSE BY ID
    // ==========================================

    public WarehouseResponse getById(
            @NotNull @Positive Long id
    ) {

        Warehouse warehouse = findWarehouse(id);

        return buildResponse(warehouse);
    }


    // ==========================================
    // GET WAREHOUSE BY CODE
    // ==========================================

    public WarehouseResponse getByCode(String code) {

        if (code == null || code.isBlank()) {

            throw new BusinessException(
                    "Warehouse code is required"
            );
        }

        Warehouse warehouse = warehouseRepository
                .findByCodeIgnoreCase(normalizeCode(code))
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Warehouse not found: " + code
                        )
                );

        return buildResponse(warehouse);
    }


    // ==========================================
    // SEARCH WAREHOUSES
    // ==========================================

    public List<WarehouseResponse> search(String keyword) {

        if (keyword == null || keyword.isBlank()) {

            return getActiveWarehouses();
        }

        String normalizedKeyword = keyword.trim();

        if (normalizedKeyword.length() > 150) {

            throw new BusinessException(
                    "Search keyword is too long"
            );
        }

        return warehouseRepository
                .searchActiveWarehouses(normalizedKeyword)
                .stream()
                .map(this::buildResponse)
                .toList();
    }


    // ==========================================
    // ARCHIVE WAREHOUSE
    // ==========================================

    @Transactional
    public void archive(
            @NotNull @Positive Long id
    ) {

        Warehouse warehouse =
                findWarehouseForUpdate(id);

        // Already archived
        if (!warehouse.isActive()) {
            return;
        }

        // Protect the default warehouse
        if (warehouse.isDefaultWarehouse()) {

            throw new BusinessException(
                    "The default warehouse cannot be archived"
            );
        }

        // Check existing physical stock
        boolean containsStock =
                warehouseStockRepository
                        .existsByWarehouseIdAndQuantityGreaterThan(
                                id,
                                0
                        );

        if (containsStock) {

            throw new BusinessException(
                    "Cannot archive a warehouse containing stock"
            );
        }

        // Check pending transfers
        long pendingTransfers =
                stockTransferRepository
                        .countByWarehouseAndStatus(
                                id,
                                TransferStatus.PENDING
                        );

        if (pendingTransfers > 0) {

            throw new BusinessException(
                    "Cannot archive a warehouse with pending transfers"
            );
        }

        warehouse.setActive(false);

        warehouseRepository.saveAndFlush(warehouse);
    }


    // ==========================================
    // RESTORE WAREHOUSE
    // ==========================================

    @Transactional
    public void restore(
            @NotNull @Positive Long id
    ) {

        Warehouse warehouse =
                findWarehouseForUpdate(id);

        if (warehouse.isActive()) {
            return;
        }

        warehouse.setActive(true);

        warehouseRepository.saveAndFlush(warehouse);
    }


    // ==========================================
    // SET DEFAULT WAREHOUSE
    // ==========================================

    @Transactional
    public WarehouseResponse setDefaultWarehouse(
            @NotNull @Positive Long id
    ) {

        // Serialize concurrent default changes
        warehouseRepository.lockDefaultWarehouseChange();

        Warehouse currentDefault =
                warehouseRepository
                        .findByDefaultWarehouseTrue()
                        .orElse(null);

        // Lock warehouses in ascending ID order
        List<Long> ids;

        if (currentDefault == null
                || currentDefault.getId().equals(id)) {

            ids = List.of(id);

        } else {

            ids = List.of(
                    currentDefault.getId(),
                    id
            );
        }

        List<Warehouse> lockedWarehouses =
                warehouseRepository
                        .findAllByIdsForUpdate(ids);

        Warehouse targetWarehouse =
                lockedWarehouses.stream()
                        .filter(w -> w.getId().equals(id))
                        .findFirst()
                        .orElseThrow(() ->
                                new ResourceNotFoundException(
                                        "Warehouse not found: " + id
                                )
                        );

        validateActiveWarehouse(targetWarehouse);

        // Already the default warehouse
        if (targetWarehouse.isDefaultWarehouse()) {

            return buildResponse(targetWarehouse);
        }

        // Remove previous default first
        for (Warehouse warehouse : lockedWarehouses) {

            if (warehouse.isDefaultWarehouse()) {

                warehouse.setDefaultWarehouse(false);

                warehouseRepository.save(warehouse);
            }
        }

        // Flush before assigning the new default
        // to respect the PostgreSQL unique index
        warehouseRepository.flush();

        targetWarehouse.setDefaultWarehouse(true);

        Warehouse savedWarehouse =
                warehouseRepository.saveAndFlush(
                        targetWarehouse
                );

        return buildResponse(savedWarehouse);
    }


    // ==========================================
    // GET DEFAULT WAREHOUSE
    // ==========================================

    public WarehouseResponse getDefaultWarehouse() {

        Warehouse warehouse =
                warehouseRepository
                        .findByDefaultWarehouseTrueAndActiveTrue()
                        .orElseThrow(() ->
                                new ResourceNotFoundException(
                                        "No active default warehouse found"
                                )
                        );

        return buildResponse(warehouse);
    }


    // ==========================================
    // WAREHOUSE DASHBOARD
    // ==========================================

    @Transactional(
            readOnly = true,
            isolation = Isolation.REPEATABLE_READ
    )
    public WarehouseDashboardResponse getDashboard(
            @NotNull @Positive Long warehouseId
    ) {

        Warehouse warehouse =
                findWarehouse(warehouseId);

        validateActiveWarehouse(warehouse);

        // -----------------------------
        // Product statistics
        // -----------------------------

        long totalProducts =
                warehouseStockRepository
                        .countActiveProductsByWarehouse(
                                warehouseId
                        );

        long totalUnits =
                warehouseStockRepository
                        .sumQuantityByWarehouse(
                                warehouseId
                        );

        BigDecimal totalStockValue =
                warehouseStockRepository
                        .calculateWarehouseStockValue(
                                warehouseId
                        );

        long availableProducts =
                warehouseStockRepository
                        .countAvailableProducts(
                                warehouseId
                        );

        long lowStockProducts =
                warehouseStockRepository
                        .countLowStockProducts(
                                warehouseId
                        );

        long outOfStockProducts =
                warehouseStockRepository
                        .countOutOfStockProducts(
                                warehouseId
                        );


        // -----------------------------
        // Transfer statistics
        // -----------------------------

        long pendingTransfers =
                stockTransferRepository
                        .countByWarehouseAndStatus(
                                warehouseId,
                                TransferStatus.PENDING
                        );

        long completedTransfers =
                stockTransferRepository
                        .countByWarehouseAndStatus(
                                warehouseId,
                                TransferStatus.COMPLETED
                        );

        long cancelledTransfers =
                stockTransferRepository
                        .countByWarehouseAndStatus(
                                warehouseId,
                                TransferStatus.CANCELLED
                        );


        // -----------------------------
        // Today's movements
        // -----------------------------

        LocalDate today =
                LocalDate.now(TUNISIA_ZONE);

        Instant startOfDay =
                today.atStartOfDay(TUNISIA_ZONE)
                        .toInstant();

        Instant endOfDay =
                today.plusDays(1)
                        .atStartOfDay(TUNISIA_ZONE)
                        .toInstant();

        long todayEntries =
                stockMovementRepository
                        .sumQuantityByWarehouseAndTypeBetweenDates(
                                warehouseId,
                                MovementType.IN,
                                startOfDay,
                                endOfDay
                        );

        long todayExits =
                stockMovementRepository
                        .sumQuantityByWarehouseAndTypeBetweenDates(
                                warehouseId,
                                MovementType.OUT,
                                startOfDay,
                                endOfDay
                        );


        // -----------------------------
        // Build dashboard response
        // -----------------------------

        return warehouseMapper.toDashboardResponse(
                warehouse,
                totalProducts,
                totalUnits,
                totalStockValue,
                availableProducts,
                lowStockProducts,
                outOfStockProducts,
                pendingTransfers,
                completedTransfers,
                cancelledTransfers,
                todayEntries,
                todayExits
        );
    }


    // ==========================================
    // COUNT WAREHOUSES
    // ==========================================

    public long countActiveWarehouses() {

        return warehouseRepository.countByActiveTrue();
    }

    public long countArchivedWarehouses() {

        return warehouseRepository.countByActiveFalse();
    }

    public long countAllWarehouses() {

        return warehouseRepository.count();
    }


    // ==========================================
    // PRIVATE METHODS
    // ==========================================

    private Warehouse findWarehouse(Long id) {

        return warehouseRepository
                .findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Warehouse not found: " + id
                        )
                );
    }


    private Warehouse findWarehouseForUpdate(Long id) {

        return warehouseRepository
                .findByIdForUpdate(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Warehouse not found: " + id
                        )
                );
    }


    private void validateActiveWarehouse(
            Warehouse warehouse
    ) {

        if (!warehouse.isActive()) {

            throw new BusinessException(
                    "Warehouse is archived: "
                            + warehouse.getCode()
            );
        }
    }


    private WarehouseResponse buildResponse(
            Warehouse warehouse
    ) {

        if (!warehouse.isActive()) {

            return warehouseMapper.toResponse(
                    warehouse,
                    0L,
                    0L,
                    BigDecimal.ZERO
            );
        }

        Long warehouseId = warehouse.getId();

        long totalProducts =
                warehouseStockRepository
                        .countActiveProductsByWarehouse(
                                warehouseId
                        );

        long totalUnits =
                warehouseStockRepository
                        .sumQuantityByWarehouse(
                                warehouseId
                        );

        BigDecimal totalStockValue =
                warehouseStockRepository
                        .calculateWarehouseStockValue(
                                warehouseId
                        );

        return warehouseMapper.toResponse(
                warehouse,
                totalProducts,
                totalUnits,
                totalStockValue
        );
    }


    private String normalizeCode(String code) {

        return code.trim()
                .toUpperCase(Locale.ROOT);
    }
}