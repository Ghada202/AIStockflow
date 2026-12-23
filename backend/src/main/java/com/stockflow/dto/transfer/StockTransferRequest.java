package com.stockflow.dto.transfer;

import jakarta.validation.Valid;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import java.util.HashSet;
import java.util.List;
import java.util.Set;

public record StockTransferRequest(

        @NotNull(message = "Source warehouse is required")
        @Positive
        Long sourceWarehouseId,

        @NotNull(message = "Destination warehouse is required")
        @Positive
        Long destinationWarehouseId,

        @Size(
                max = 1000,
                message = "Reason must not exceed 1000 characters"
        )
        String reason,

        @NotEmpty(message = "At least one product is required")
        @Size(
                max = 100,
                message = "A transfer cannot contain more than 100 products"
        )
        List<@NotNull @Valid StockTransferItemRequest> items

) {

    @AssertTrue(
            message = "Source and destination warehouses must be different"
    )
    public boolean isDifferentWarehouses() {

        if (sourceWarehouseId == null
                || destinationWarehouseId == null) {
            return true;
        }

        return !sourceWarehouseId.equals(destinationWarehouseId);
    }

    @AssertTrue(
            message = "Duplicate products are not allowed in a transfer"
    )
    public boolean isUniqueProducts() {

        if (items == null) {
            return true;
        }

        Set<Long> productIds = new HashSet<>();

        for (StockTransferItemRequest item : items) {

            if (item == null || item.productId() == null) {
                continue;
            }

            if (!productIds.add(item.productId())) {
                return false;
            }
        }

        return true;
    }
}