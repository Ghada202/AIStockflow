package org.example.stock.service;

import org.example.stock.dto.dashboard.DashboardResponse;
import org.example.stock.enums.MovementType;

import org.example.stock.repository.ProductRepository;
import org.example.stock.repository.CategoryRepository;
import org.example.stock.repository.SupplierRepository;
import org.example.stock.repository.StockMovementRepository;
import org.example.stock.repository.NotificationRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.annotation.Isolation;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;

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
    private final StockMovementRepository stockMovementRepository;
    private final NotificationRepository notificationRepository;

    private static final ZoneId ZONE_ID =
            ZoneId.of("Africa/Tunis");

    // Get dashboard statistics
    public DashboardResponse getDashboard() {

        long totalProducts =
                productRepository.countByActiveTrue();

        long totalCategories =
                categoryRepository.countByActiveTrue();

        long totalSuppliers =
                supplierRepository.countByActiveTrue();

        long totalUnits =
                productRepository.sumActiveStockQuantity();

        BigDecimal totalStockValue =
                productRepository.calculateTotalStockValue();

        long availableProducts =
                productRepository.countByActiveTrueAndQuantityGreaterThan(0);

        long lowStockProducts =
                productRepository.countLowStockProducts();

        long outOfStockProducts =
                productRepository.countByActiveTrueAndQuantity(0);

        long totalMovements =
                stockMovementRepository.count();

        long unresolvedNotifications =
                notificationRepository.countByResolvedFalse();

        // Today's date in Tunisia
        LocalDate today = LocalDate.now(ZONE_ID);

        Instant startOfDay = today
                .atStartOfDay(ZONE_ID)
                .toInstant();

        Instant endOfDay = today
                .plusDays(1)
                .atStartOfDay(ZONE_ID)
                .toInstant();

        // Today's stock entries
        long todayEntries =
                stockMovementRepository.sumQuantityByTypeAndPeriod(
                        MovementType.IN,
                        startOfDay,
                        endOfDay
                );

        // Today's stock exits
        long todayExits =
                stockMovementRepository.sumQuantityByTypeAndPeriod(
                        MovementType.OUT,
                        startOfDay,
                        endOfDay
                );

        return new DashboardResponse(
                totalProducts,
                totalCategories,
                totalSuppliers,
                totalUnits,
                totalStockValue,
                availableProducts,
                lowStockProducts,
                outOfStockProducts,
                totalMovements,
                todayEntries,
                todayExits,
                unresolvedNotifications
        );
    }
}