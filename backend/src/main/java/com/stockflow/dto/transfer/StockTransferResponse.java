package com.stockflow.dto.transfer;

import com.stockflow.enums.TransferStatus;

import java.time.Instant;
import java.util.List;

public record StockTransferResponse(

        Long id,

        String reference,

        Long sourceWarehouseId,

        String sourceWarehouseCode,

        String sourceWarehouseName,

        Long destinationWarehouseId,

        String destinationWarehouseCode,

        String destinationWarehouseName,

        Long userId,

        String userFullName,

        Long completedById,

        String completedByFullName,

        TransferStatus status,

        String reason,

        List<StockTransferItemResponse> items,

        Integer totalProducts,

        Long totalQuantity,

        Instant createdAt,

        Instant completedAt,

        Instant cancelledAt

) {
}