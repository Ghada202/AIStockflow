package com.stockflow.dto.transfer;

public record StockTransferItemResponse(

        Long id,

        Long productId,

        String productSku,

        String productName,

        String barcode,

        Integer quantity

) {
}