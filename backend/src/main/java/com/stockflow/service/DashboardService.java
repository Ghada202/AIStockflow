package com.stockflow.service;

import com.stockflow.dto.dashboard.CategoryStockResponse;
import com.stockflow.dto.dashboard.DailyMovementResponse;
import com.stockflow.dto.dashboard.DashboardResponse;
import com.stockflow.dto.dashboard.EmployeeDashboardResponse;
import com.stockflow.dto.dashboard.GlobalDashboardResponse;
import com.stockflow.dto.dashboard.StockStatusResponse;
import com.stockflow.dto.dashboard.TransferStatsResponse;
import com.stockflow.dto.dashboard.WarehouseSummaryResponse;

import com.stockflow.dto.warehouse.WarehouseDashboardResponse;

import com.stockflow.entity.Warehouse;

import com.stockflow.enums.MovementType;
import com.stockflow.enums.TransferStatus;

import com.stockflow.exception.BusinessException;
import com.stockflow.exception.ResourceNotFoundException;

import com.stockflow.repository.CategoryRepository;
import com.stockflow.repository.NotificationRepository;
import com.stockflow.repository.ProductRepository;
import com.stockflow.repository.StockMovementRepository;
import com.stockflow.repository.StockTransferRepository;
import com.stockflow.repository.SupplierRepository;
import com.stockflow.repository.UserRepository;
import com.stockflow.repository.WarehouseRepository;
import com.stockflow.repository.WarehouseStockRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Transactional(
        readOnly = true,
        isolation = Isolation.REPEATABLE_READ
)
public class DashboardService {

    private final ProductRepository productRepository;

    private final CategoryRepository categoryRepository;

    private final SupplierRepository supplierRepository;

    private final UserRepository userRepository;

    private final WarehouseRepository warehouseRepository;

    private final WarehouseStockRepository warehouseStockRepository;

    private final StockMovementRepository stockMovementRepository;

    private final StockTransferRepository stockTransferRepository;

    private final NotificationRepository notificationRepository;


    private static final ZoneId TUNISIA_ZONE =
            ZoneId.of("Africa/Tunis");

    private static final int DEFAULT_CHART_DAYS = 7;

    private static final int MAX_CHART_DAYS = 91;


    // ==========================================
    // LEGACY DASHBOARD - STOCKFLOW V4
    // ==========================================

    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public DashboardResponse getDashboard() {

        LocalDate today = LocalDate.now(TUNISIA_ZONE);

        Instant startDate = startOfDay(today);

        Instant endDate = startOfDay(today.plusDays(1));

        StockStatusResponse stockStatus =
                calculateGlobalStockStatus();

        return new DashboardResponse(

                productRepository.countByActiveTrue(),

                categoryRepository.countByActiveTrue(),

                supplierRepository.countByActiveTrue(),

                safeLong(
                        warehouseStockRepository
                                .dashboardTotalUnits()
                ),

                safeDecimal(
                        warehouseStockRepository
                                .dashboardTotalStockValue()
                ),

                stockStatus.availableProducts(),

                stockStatus.lowStockProducts(),

                stockStatus.outOfStockProducts(),

                stockMovementRepository.count(),

                calculateExternalEntries(
                        startDate,
                        endDate
                ),

                calculateExternalExits(
                        startDate,
                        endDate
                ),

                notificationRepository.countByResolvedFalse()
        );
    }


    // Compatibility with existing controllers

    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public DashboardResponse getStats() {

        return getDashboard();
    }


    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public DashboardResponse getDashboardStats() {

        return getDashboard();
    }


    // ==========================================
    // GLOBAL DASHBOARD V5
    // ==========================================

    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public GlobalDashboardResponse getGlobalDashboard() {

        LocalDate today = LocalDate.now(TUNISIA_ZONE);

        LocalDate from =
                today.minusDays(DEFAULT_CHART_DAYS - 1L);

        return buildGlobalDashboard(from, today);
    }


    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public GlobalDashboardResponse getGlobalDashboard(
            LocalDate from,
            LocalDate to
    ) {

        validateDateRange(from, to);

        return buildGlobalDashboard(from, to);
    }


    // ==========================================
    // ADMIN DASHBOARD
    // ==========================================

    @PreAuthorize("hasRole('ADMIN')")
    public GlobalDashboardResponse getAdminDashboard() {

        LocalDate today = LocalDate.now(TUNISIA_ZONE);

        return buildGlobalDashboard(

                today.minusDays(DEFAULT_CHART_DAYS - 1L),

                today
        );
    }


    // ==========================================
    // MANAGER DASHBOARD
    // ==========================================

    @PreAuthorize("hasRole('MANAGER')")
    public GlobalDashboardResponse getManagerDashboard() {

        LocalDate today = LocalDate.now(TUNISIA_ZONE);

        return buildGlobalDashboard(

                today.minusDays(DEFAULT_CHART_DAYS - 1L),

                today
        );
    }


    // ==========================================
    // BUILD GLOBAL DASHBOARD
    // ==========================================

    private GlobalDashboardResponse buildGlobalDashboard(
            LocalDate from,
            LocalDate to
    ) {

        validateDateRange(from, to);

        LocalDate today = LocalDate.now(TUNISIA_ZONE);

        Instant todayStart = startOfDay(today);

        Instant todayEnd =
                startOfDay(today.plusDays(1));

        StockStatusResponse stockStatus =
                calculateGlobalStockStatus();

        TransferStatsResponse transferStats =
                calculateTransferStats(
                        todayStart,
                        todayEnd
                );

        List<WarehouseSummaryResponse> warehouses =
                buildWarehouseSummaries();

        List<CategoryStockResponse> categoryStocks =
                productRepository.getCategoryStockStatistics();

        List<DailyMovementResponse> dailyMovements =
                buildDailyMovements(
                        null,
                        from,
                        to
                );

        // User statistics are restricted to Admin

        boolean admin = isAdmin();

        Long totalUsers = admin
                ? userRepository.count()
                : null;

        Long activeUsers = admin
                ? userRepository.countByActiveTrue()
                : null;

        return new GlobalDashboardResponse(

                warehouseRepository.count(),

                warehouseRepository.countByActiveTrue(),

                warehouseRepository.countByActiveFalse(),

                productRepository.countByActiveTrue(),

                categoryRepository.countByActiveTrue(),

                supplierRepository.countByActiveTrue(),

                safeLong(
                        warehouseStockRepository
                                .dashboardTotalUnits()
                ),

                safeDecimal(
                        warehouseStockRepository
                                .dashboardTotalStockValue()
                ),

                totalUsers,

                activeUsers,

                stockMovementRepository.count(),

                calculateExternalEntries(
                        todayStart,
                        todayEnd
                ),

                calculateExternalExits(
                        todayStart,
                        todayEnd
                ),

                notificationRepository.countByResolvedFalse(),

                warehouseStockRepository
                        .dashboardCountLocalLowStock(),

                warehouseStockRepository
                        .dashboardCountLocalOutOfStock(),

                stockStatus,

                transferStats,

                warehouses,

                categoryStocks,

                dailyMovements,

                Instant.now()
        );
    }


    // ==========================================
    // EMPLOYEE DASHBOARD
    // ==========================================

    @PreAuthorize(
            "hasAnyRole('ADMIN', 'MANAGER', 'EMPLOYEE')"
    )
    public EmployeeDashboardResponse getEmployeeDashboard() {

        LocalDate today = LocalDate.now(TUNISIA_ZONE);

        Instant todayStart = startOfDay(today);

        Instant todayEnd =
                startOfDay(today.plusDays(1));

        StockStatusResponse status =
                calculateGlobalStockStatus();

        List<EmployeeDashboardResponse.WarehouseStockSummary>
                warehouseSummaries =
                new ArrayList<>();

        List<Warehouse> warehouses =
                warehouseRepository
                        .findByActiveTrueOrderByNameAsc();

        for (Warehouse warehouse : warehouses) {

            Long warehouseId = warehouse.getId();

            warehouseSummaries.add(

                    new EmployeeDashboardResponse
                            .WarehouseStockSummary(

                            warehouseId,

                            warehouse.getCode(),

                            warehouse.getName(),

                            warehouseStockRepository
                                    .dashboardCountProductsByWarehouse(
                                            warehouseId
                                    ),

                            safeLong(
                                    warehouseStockRepository
                                            .dashboardUnitsByWarehouse(
                                                    warehouseId
                                            )
                            ),

                            warehouseStockRepository
                                    .dashboardLowStockByWarehouse(
                                            warehouseId
                                    ),

                            warehouseStockRepository
                                    .dashboardOutOfStockByWarehouse(
                                            warehouseId
                                    )
                    )
            );
        }

        return new EmployeeDashboardResponse(

                warehouseRepository.countByActiveTrue(),

                productRepository.countByActiveTrue(),

                safeLong(
                        warehouseStockRepository
                                .dashboardTotalUnits()
                ),

                status.availableProducts(),

                status.healthyProducts(),

                status.lowStockProducts(),

                status.outOfStockProducts(),

                calculateExternalEntries(
                        todayStart,
                        todayEnd
                ),

                calculateExternalExits(
                        todayStart,
                        todayEnd
                ),

                List.copyOf(warehouseSummaries),

                buildDailyMovements(

                        null,

                        today.minusDays(
                                DEFAULT_CHART_DAYS - 1L
                        ),

                        today
                ),

                Instant.now()
        );
    }


    // ==========================================
    // DASHBOARD BY WAREHOUSE
    // ==========================================

    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public WarehouseDashboardResponse getWarehouseDashboard(
            Long warehouseId
    ) {

        Warehouse warehouse =
                findActiveWarehouse(warehouseId);

        LocalDate today = LocalDate.now(TUNISIA_ZONE);

        Instant todayStart = startOfDay(today);

        Instant todayEnd =
                startOfDay(today.plusDays(1));

        return new WarehouseDashboardResponse(

                warehouse.getId(),

                warehouse.getCode(),

                warehouse.getName(),

                warehouseStockRepository
                        .dashboardCountProductsByWarehouse(
                                warehouseId
                        ),

                safeLong(
                        warehouseStockRepository
                                .dashboardUnitsByWarehouse(
                                        warehouseId
                                )
                ),

                safeDecimal(
                        warehouseStockRepository
                                .dashboardValueByWarehouse(
                                        warehouseId
                                )
                ),

                warehouseStockRepository
                        .dashboardAvailableByWarehouse(
                                warehouseId
                        ),

                warehouseStockRepository
                        .dashboardHealthyByWarehouse(
                                warehouseId
                        ),

                warehouseStockRepository
                        .dashboardLowStockByWarehouse(
                                warehouseId
                        ),

                warehouseStockRepository
                        .dashboardOutOfStockByWarehouse(
                                warehouseId
                        ),

                stockTransferRepository
                        .countByWarehouseAndStatus(
                                warehouseId,
                                TransferStatus.PENDING
                        ),

                stockTransferRepository
                        .countByWarehouseAndStatus(
                                warehouseId,
                                TransferStatus.COMPLETED
                        ),

                stockTransferRepository
                        .countByWarehouseAndStatus(
                                warehouseId,
                                TransferStatus.CANCELLED
                        ),

                safeLong(
                        stockMovementRepository
                                .sumMovementsByWarehouse(
                                        warehouseId,
                                        MovementType.IN,
                                        todayStart,
                                        todayEnd
                                )
                ),

                safeLong(
                        stockMovementRepository
                                .sumMovementsByWarehouse(
                                        warehouseId,
                                        MovementType.OUT,
                                        todayStart,
                                        todayEnd
                                )
                )
        );
    }


    // ==========================================
    // ALL WAREHOUSE STATISTICS
    // ==========================================

    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public List<WarehouseSummaryResponse> getWarehouseSummaries() {

        return buildWarehouseSummaries();
    }


    private List<WarehouseSummaryResponse>
    buildWarehouseSummaries() {

        return warehouseRepository
                .findByActiveTrueOrderByNameAsc()
                .stream()
                .map(this::buildWarehouseSummary)
                .toList();
    }


    private WarehouseSummaryResponse buildWarehouseSummary(
            Warehouse warehouse
    ) {

        Long warehouseId = warehouse.getId();

        return new WarehouseSummaryResponse(

                warehouseId,

                warehouse.getCode(),

                warehouse.getName(),

                warehouse.getCity(),

                warehouse.isDefaultWarehouse(),

                warehouseStockRepository
                        .dashboardCountProductsByWarehouse(
                                warehouseId
                        ),

                safeLong(
                        warehouseStockRepository
                                .dashboardUnitsByWarehouse(
                                        warehouseId
                                )
                ),

                safeDecimal(
                        warehouseStockRepository
                                .dashboardValueByWarehouse(
                                        warehouseId
                                )
                ),

                warehouseStockRepository
                        .dashboardHealthyByWarehouse(
                                warehouseId
                        ),

                warehouseStockRepository
                        .dashboardLowStockByWarehouse(
                                warehouseId
                        ),

                warehouseStockRepository
                        .dashboardOutOfStockByWarehouse(
                                warehouseId
                        ),

                stockTransferRepository
                        .countByWarehouseAndStatus(
                                warehouseId,
                                TransferStatus.PENDING
                        )
        );
    }


    // ==========================================
    // GLOBAL STOCK STATUS
    // ==========================================

    @PreAuthorize(
            "hasAnyRole('ADMIN', 'MANAGER', 'EMPLOYEE')"
    )
    public StockStatusResponse getStockStatus() {

        return calculateGlobalStockStatus();
    }


    private StockStatusResponse calculateGlobalStockStatus() {

        return new StockStatusResponse(

                productRepository
                        .countGlobalAvailableProducts(),

                productRepository
                        .countGlobalHealthyProducts(),

                productRepository
                        .countGlobalLowStockProducts(),

                productRepository
                        .countGlobalOutOfStockProducts()
        );
    }


    // ==========================================
    // CATEGORY STATISTICS
    // ==========================================

    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public List<CategoryStockResponse> getCategoryStocks() {

        return productRepository
                .getCategoryStockStatistics();
    }


    // ==========================================
    // TRANSFER STATISTICS
    // ==========================================

    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public TransferStatsResponse getTransferStats() {

        LocalDate today = LocalDate.now(TUNISIA_ZONE);

        return calculateTransferStats(

                startOfDay(today),

                startOfDay(today.plusDays(1))
        );
    }


    private TransferStatsResponse calculateTransferStats(
            Instant startDate,
            Instant endDate
    ) {

        return new TransferStatsResponse(

                stockTransferRepository.count(),

                stockTransferRepository.countByStatus(
                        TransferStatus.PENDING
                ),

                stockTransferRepository.countByStatus(
                        TransferStatus.COMPLETED
                ),

                stockTransferRepository.countByStatus(
                        TransferStatus.CANCELLED
                ),

                stockTransferRepository
                        .countCompletedTransfersBetweenDates(
                                TransferStatus.COMPLETED,
                                startDate,
                                endDate
                        )
        );
    }


    // ==========================================
    // GLOBAL DAILY MOVEMENTS
    // ==========================================

    @PreAuthorize(
            "hasAnyRole('ADMIN', 'MANAGER', 'EMPLOYEE')"
    )
    public List<DailyMovementResponse> getDailyMovements(
            LocalDate from,
            LocalDate to
    ) {

        return buildDailyMovements(
                null,
                from,
                to
        );
    }


    // ==========================================
    // DAILY MOVEMENTS BY WAREHOUSE
    // ==========================================

    @PreAuthorize(
            "hasAnyRole('ADMIN', 'MANAGER', 'EMPLOYEE')"
    )
    public List<DailyMovementResponse>
    getWarehouseDailyMovements(
            Long warehouseId,
            LocalDate from,
            LocalDate to
    ) {

        findActiveWarehouse(warehouseId);

        return buildDailyMovements(
                warehouseId,
                from,
                to
        );
    }


    // ==========================================
    // BUILD CHART DATA
    // ==========================================

    private List<DailyMovementResponse> buildDailyMovements(
            Long warehouseId,
            LocalDate from,
            LocalDate to
    ) {

        validateDateRange(from, to);

        Instant startDate = startOfDay(from);

        Instant endDate =
                startOfDay(to.plusDays(1));

        List<Object[]> rows;

        if (warehouseId == null) {

            rows = stockMovementRepository
                    .dashboardDailyGlobalMovements(
                            startDate,
                            endDate
                    );

        } else {

            rows = stockMovementRepository
                    .dashboardDailyWarehouseMovements(
                            warehouseId,
                            startDate,
                            endDate
                    );
        }

        Map<LocalDate, DailyMovementResponse> byDate =
                new HashMap<>();

        for (Object[] row : rows) {

            LocalDate date = convertDate(row[0]);

            DailyMovementResponse response =
                    new DailyMovementResponse(

                            date,

                            numberToLong(row[1]),

                            numberToLong(row[2]),

                            numberToLong(row[3]),

                            numberToLong(row[4])
                    );

            byDate.put(date, response);
        }

        List<DailyMovementResponse> result =
                new ArrayList<>();

        // Fill days without movements with zeros

        for (
                LocalDate date = from;
                !date.isAfter(to);
                date = date.plusDays(1)
        ) {

            DailyMovementResponse response =
                    byDate.getOrDefault(

                            date,

                            new DailyMovementResponse(
                                    date,
                                    0L,
                                    0L,
                                    0L,
                                    0L
                            )
                    );

            result.add(response);
        }

        return List.copyOf(result);
    }


    // ==========================================
    // EXTERNAL STOCK ENTRIES
    // ==========================================

    private long calculateExternalEntries(
            Instant startDate,
            Instant endDate
    ) {

        return safeLong(

                stockMovementRepository
                        .sumExternalMovements(
                                MovementType.IN,
                                startDate,
                                endDate
                        )
        );
    }


    // ==========================================
    // EXTERNAL STOCK EXITS
    // ==========================================

    private long calculateExternalExits(
            Instant startDate,
            Instant endDate
    ) {

        return safeLong(

                stockMovementRepository
                        .sumExternalMovements(
                                MovementType.OUT,
                                startDate,
                                endDate
                        )
        );
    }


    // ==========================================
    // FIND ACTIVE WAREHOUSE
    // ==========================================

    private Warehouse findActiveWarehouse(
            Long warehouseId
    ) {

        if (warehouseId == null || warehouseId <= 0) {

            throw new BusinessException(
                    "Valid warehouse ID is required"
            );
        }

        return warehouseRepository
                .findByIdAndActiveTrue(warehouseId)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Active warehouse not found: "
                                        + warehouseId
                        )
                );
    }


    // ==========================================
    // VALIDATE DATE RANGE
    // ==========================================

    private void validateDateRange(
            LocalDate from,
            LocalDate to
    ) {

        if (from == null || to == null) {

            throw new BusinessException(
                    "Start date and end date are required"
            );
        }

        if (from.isAfter(to)) {

            throw new BusinessException(
                    "Start date cannot be after end date"
            );
        }

        LocalDate today = LocalDate.now(TUNISIA_ZONE);

        if (to.isAfter(today)) {

            throw new BusinessException(
                    "End date cannot be in the future"
            );
        }

        long days =
                ChronoUnit.DAYS.between(from, to) + 1;

        if (days > MAX_CHART_DAYS) {

            throw new BusinessException(
                    "Date range cannot exceed "
                            + MAX_CHART_DAYS
                            + " days"
            );
        }
    }


    // ==========================================
    // TIMEZONE MANAGEMENT
    // ==========================================

    private Instant startOfDay(LocalDate date) {

        return date
                .atStartOfDay(TUNISIA_ZONE)
                .toInstant();
    }


    // ==========================================
    // CHECK ADMIN ROLE
    // ==========================================

    private boolean isAdmin() {

        Authentication authentication =
                SecurityContextHolder
                        .getContext()
                        .getAuthentication();

        if (authentication == null
                || !authentication.isAuthenticated()) {

            return false;
        }

        return authentication
                .getAuthorities()
                .stream()
                .anyMatch(authority ->
                        "ROLE_ADMIN".equals(
                                authority.getAuthority()
                        )
                );
    }


    // ==========================================
    // SAFE CONVERSIONS
    // ==========================================

    private long safeLong(Long value) {

        return value == null ? 0L : value;
    }


    private BigDecimal safeDecimal(BigDecimal value) {

        return value == null
                ? BigDecimal.ZERO
                : value;
    }


    private long numberToLong(Object value) {

        if (value == null) {

            return 0L;
        }

        if (value instanceof Number number) {

            return number.longValue();
        }

        throw new IllegalStateException(
                "Unexpected numeric result: " + value
        );
    }


    private LocalDate convertDate(Object value) {

        if (value instanceof LocalDate date) {

            return date;
        }

        if (value instanceof java.sql.Date date) {

            return date.toLocalDate();
        }

        throw new IllegalStateException(
                "Unexpected date result: " + value
        );
    }
}