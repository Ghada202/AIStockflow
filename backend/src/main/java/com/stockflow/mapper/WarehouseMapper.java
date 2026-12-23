package com.stockflow.mapper;

import com.stockflow.dto.warehouse.WarehouseRequest;
import com.stockflow.dto.warehouse.WarehouseResponse;
import com.stockflow.dto.warehouse.WarehouseDashboardResponse;
import com.stockflow.entity.Warehouse;

import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.Locale;

@Component
public class WarehouseMapper {

    public Warehouse toEntity(WarehouseRequest request) {

        return Warehouse.builder()
                .code(normalizeCode(request.code()))
                .name(request.name().trim())
                .address(normalizeOptional(request.address()))
                .city(normalizeOptional(request.city()))
                .phone(normalizeOptional(request.phone()))
                .email(normalizeOptional(request.email()))
                .active(true)
                .defaultWarehouse(false)
                .build();
    }

    public void updateEntity(
            Warehouse warehouse,
            WarehouseRequest request
    ) {

        warehouse.setCode(normalizeCode(request.code()));
        warehouse.setName(request.name().trim());

        warehouse.setAddress(
                normalizeOptional(request.address())
        );

        warehouse.setCity(
                normalizeOptional(request.city())
        );

        warehouse.setPhone(
                normalizeOptional(request.phone())
        );

        warehouse.setEmail(
                normalizeOptional(request.email())
        );
    }

    public WarehouseResponse toResponse(
            Warehouse warehouse,
            Long totalProducts,
            Long totalUnits,
            BigDecimal totalStockValue
    ) {

        return new WarehouseResponse(
                warehouse.getId(),
                warehouse.getCode(),
                warehouse.getName(),
                warehouse.getAddress(),
                warehouse.getCity(),
                warehouse.getPhone(),
                warehouse.getEmail(),
                warehouse.isActive(),
                warehouse.isDefaultWarehouse(),
                totalProducts,
                totalUnits,
                totalStockValue,
                warehouse.getCreatedAt(),
                warehouse.getUpdatedAt()
        );
    }

    public WarehouseDashboardResponse toDashboardResponse(
            Warehouse warehouse,
            long totalProducts,
            long totalUnits,
            BigDecimal totalStockValue,
            long availableProducts,
            long lowStockProducts,
            long outOfStockProducts,
            long pendingTransfers,
            long completedTransfers,
            long cancelledTransfers,
            long todayEntries,
            long todayExits
    ) {

        long healthyProducts =
                availableProducts - lowStockProducts;

        return new WarehouseDashboardResponse(
                warehouse.getId(),
                warehouse.getCode(),
                warehouse.getName(),
                totalProducts,
                totalUnits,
                totalStockValue,
                availableProducts,
                healthyProducts,
                lowStockProducts,
                outOfStockProducts,
                pendingTransfers,
                completedTransfers,
                cancelledTransfers,
                todayEntries,
                todayExits
        );
    }

    private String normalizeCode(String code) {

        return code.trim().toUpperCase(Locale.ROOT);
    }

    private String normalizeOptional(String value) {

        if (value == null || value.isBlank()) {
            return null;
        }

        return value.trim();
    }
}