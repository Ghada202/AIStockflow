import type {
    PurchaseOrderRequest,
    PurchaseOrderItemRequest,
} from "../../../types/commercial";

export type PurchaseFormErrors =
    Record<string, string>;

export function createEmptyPurchaseItem():
    PurchaseOrderItemRequest {
    return {
        productId: 0,
        quantity: 1,
        unitPrice: 0,
        discountRate: 0,
        taxRate: 0,
    };
}

export function createEmptyPurchase():
    PurchaseOrderRequest {
    return {
        supplierId: 0,
        warehouseId: 0,
        items: [createEmptyPurchaseItem()],
    };
}

export function validatePurchase(
    request: PurchaseOrderRequest
): PurchaseFormErrors {
    const errors: PurchaseFormErrors = {};

    if (
        !Number.isSafeInteger(request.supplierId) ||
        request.supplierId <= 0
    ) {
        errors.supplierId = "Select a supplier.";
    }

    if (
        !Number.isSafeInteger(request.warehouseId) ||
        request.warehouseId <= 0
    ) {
        errors.warehouseId = "Select a warehouse.";
    }

    if (!request.items.length) {
        errors.items = "Add at least one product.";
    }

    const productIds = new Set<number>();

    request.items.forEach((item, index) => {
        const prefix = `items[${index}]`;

        if (
            !Number.isSafeInteger(item.productId) ||
            item.productId <= 0
        ) {
            errors[`${prefix}.productId`] =
                "Select a product.";
        } else if (productIds.has(item.productId)) {
            errors[`${prefix}.productId`] =
                "Product already selected.";
        }

        productIds.add(item.productId);

        if (
            !Number.isSafeInteger(item.quantity) ||
            item.quantity <= 0
        ) {
            errors[`${prefix}.quantity`] =
                "Quantity must be a positive integer.";
        }

        if (
            !Number.isFinite(item.unitPrice) ||
            item.unitPrice < 0
        ) {
            errors[`${prefix}.unitPrice`] =
                "Invalid unit price.";
        }

        if (
            !Number.isFinite(item.discountRate) ||
            item.discountRate < 0 ||
            item.discountRate > 100
        ) {
            errors[`${prefix}.discountRate`] =
                "Discount must be between 0 and 100.";
        }

        if (
            !Number.isFinite(item.taxRate) ||
            item.taxRate < 0 ||
            item.taxRate > 100
        ) {
            errors[`${prefix}.taxRate`] =
                "Invalid tax rate.";
        }
    });

    return errors;
}