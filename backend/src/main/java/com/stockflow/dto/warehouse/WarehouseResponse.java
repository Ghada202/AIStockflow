package com.stockflow.dto.warehouse;

import java.math.BigDecimal;
import java.time.Instant;

public record WarehouseResponse(

        Long id,

        String code,

        String name,

        String address,

        String city,

        String phone,

        String email,

        boolean active,

        boolean defaultWarehouse,

        Long totalProducts,

        Long totalUnits,

        BigDecimal totalStockValue,

        Instant createdAt,

        Instant updatedAt

) {
}