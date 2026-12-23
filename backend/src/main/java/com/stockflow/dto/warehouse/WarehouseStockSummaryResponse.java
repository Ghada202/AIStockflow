package com.stockflow.dto.warehouse;

public record WarehouseStockSummaryResponse(

        Long id,

        Long warehouseId,

        String warehouseCode,

        String warehouseName,

        Long productId,

        String productSku,

        String productName,

        String barcode,

        String categoryName,

        Integer quantity,

        Integer minStock,

        String stockStatus

) {

    public static WarehouseStockSummaryResponse from(
            WarehouseStockResponse stock
    ) {

        return new WarehouseStockSummaryResponse(

                stock.id(),
                stock.warehouseId(),
                stock.warehouseCode(),
                stock.warehouseName(),
                stock.productId(),
                stock.productSku(),
                stock.productName(),
                stock.barcode(),
                stock.categoryName(),
                stock.quantity(),
                stock.minStock(),
                stock.stockStatus()
        );
    }
}