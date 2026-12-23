package com.stockflow.mapper;

import com.stockflow.dto.transfer.StockTransferRequest;
import com.stockflow.dto.transfer.StockTransferResponse;
import com.stockflow.dto.transfer.StockTransferItemRequest;
import com.stockflow.dto.transfer.StockTransferItemResponse;

import com.stockflow.entity.StockTransfer;
import com.stockflow.entity.StockTransferItem;
import com.stockflow.entity.Warehouse;
import com.stockflow.entity.Product;
import com.stockflow.entity.User;

import com.stockflow.enums.TransferStatus;

import org.springframework.stereotype.Component;

import java.util.List;

@Component
public class StockTransferMapper {

    // =========================
    // CREATE TRANSFER ENTITY
    // =========================

    public StockTransfer toEntity(
            StockTransferRequest request,
            Warehouse sourceWarehouse,
            Warehouse destinationWarehouse,
            User user,
            String reference
    ) {

        return StockTransfer.builder()
                .reference(reference)
                .sourceWarehouse(sourceWarehouse)
                .destinationWarehouse(destinationWarehouse)
                .user(user)
                .status(TransferStatus.PENDING)
                .reason(normalizeReason(request.reason()))
                .build();
    }

    // =========================
    // CREATE TRANSFER ITEM
    // =========================

    public StockTransferItem toItemEntity(
            StockTransferItemRequest request,
            Product product
    ) {

        return StockTransferItem.builder()
                .product(product)
                .quantity(request.quantity())
                .build();
    }

    // =========================
    // ITEM RESPONSE
    // =========================

    public StockTransferItemResponse toItemResponse(
            StockTransferItem item
    ) {

        Product product = item.getProduct();

        return new StockTransferItemResponse(
                item.getId(),
                product.getId(),
                product.getSku(),
                product.getName(),
                product.getBarcode(),
                item.getQuantity()
        );
    }

    // =========================
    // TRANSFER RESPONSE
    // =========================

    public StockTransferResponse toResponse(
            StockTransfer transfer
    ) {

        Warehouse source =
                transfer.getSourceWarehouse();

        Warehouse destination =
                transfer.getDestinationWarehouse();

        User user =
                transfer.getUser();

        User completedBy =
                transfer.getCompletedBy();

        List<StockTransferItemResponse> items =
                transfer.getItems()
                        .stream()
                        .map(this::toItemResponse)
                        .toList();

        long totalQuantity = items.stream()
                .mapToLong(
                        StockTransferItemResponse::quantity
                )
                .sum();

        return new StockTransferResponse(
                transfer.getId(),
                transfer.getReference(),

                source.getId(),
                source.getCode(),
                source.getName(),

                destination.getId(),
                destination.getCode(),
                destination.getName(),

                user.getId(),
                user.getFullName(),

                completedBy != null
                        ? completedBy.getId()
                        : null,

                completedBy != null
                        ? completedBy.getFullName()
                        : null,

                transfer.getStatus(),
                transfer.getReason(),

                items,
                items.size(),
                totalQuantity,

                transfer.getCreatedAt(),
                transfer.getCompletedAt(),
                transfer.getCancelledAt()
        );
    }

    // =========================
    // NORMALIZATION
    // =========================

    private String normalizeReason(String reason) {

        if (reason == null || reason.isBlank()) {
            return null;
        }

        return reason.trim();
    }
}