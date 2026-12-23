package org.example.stock.exception;

public class InsufficientStockException extends RuntimeException {

    public InsufficientStockException(String message) {
        super(message);
    }

    public InsufficientStockException(
            String productName,
            int availableQuantity,
            int requestedQuantity) {

        super(String.format(
                "Insufficient stock for product '%s'. " +
                        "Available: %d, Requested: %d",
                productName,
                availableQuantity,
                requestedQuantity
        ));
    }
}