package com.stockflow.dto.warehouse;

public record WarehouseSummaryResponse(

        Long id,

        String code,

        String name,

        String city,

        boolean active,

        boolean defaultWarehouse

) {

    public static WarehouseSummaryResponse from(
            WarehouseResponse warehouse
    ) {

        return new WarehouseSummaryResponse(

                warehouse.id(),

                warehouse.code(),

                warehouse.name(),

                warehouse.city(),

                warehouse.active(),

                warehouse.defaultWarehouse()
        );
    }
}