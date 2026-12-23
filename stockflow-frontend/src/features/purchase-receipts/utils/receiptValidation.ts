import type {
    PurchaseOrderSummaryResponse,
    PurchaseReceiptRequest,
} from "../../../types/commercial";

export type ReceiptQuantities = Record<number, number>;

export type ReceiptFormErrors = Record<string, string>;

export function canReceivePurchase(
    purchase: PurchaseOrderSummaryResponse
): boolean {
    return (
        (
            purchase.status === "CONFIRMED" ||
            purchase.status === "PARTIALLY_RECEIVED"
        ) &&
        purchase.items.some(
            (item) => item.remainingQuantity > 0
        )
    );
}

export function createEmptyQuantities(
    purchase: PurchaseOrderSummaryResponse
): ReceiptQuantities {
    return Object.fromEntries(
        purchase.items.map(
            (item) => [item.id, 0]
        )
    );
}

export function createFullQuantities(
    purchase: PurchaseOrderSummaryResponse
): ReceiptQuantities {
    return Object.fromEntries(
        purchase.items.map(
            (item) => [
                item.id,
                item.remainingQuantity,
            ]
        )
    );
}

export function validateReceipt(
    purchase: PurchaseOrderSummaryResponse,
    quantities: ReceiptQuantities
): ReceiptFormErrors {
    const errors: ReceiptFormErrors = {};

    if (!canReceivePurchase(purchase)) {
        errors.purchase =
            "This purchase order cannot be received.";
    }

    let total = 0;

    purchase.items.forEach((item) => {
        const quantity = quantities[item.id] ?? 0;

        if (
            !Number.isSafeInteger(quantity) ||
            quantity < 0
        ) {
            errors[`item-${item.id}`] =
                "Enter a valid non-negative integer.";
        } else if (
            quantity > item.remainingQuantity
        ) {
            errors[`item-${item.id}`] =
                `Maximum allowed: ${item.remainingQuantity}`;
        } else {
            total += quantity;
        }
    });

    if (total <= 0) {
        errors.items =
            "Enter at least one quantity to receive.";
    }

    return errors;
}

export function buildReceiptRequest(
    purchase: PurchaseOrderSummaryResponse,
    quantities: ReceiptQuantities,
    requestKey: string
): PurchaseReceiptRequest {
    return {
        requestKey,

        items: purchase.items
            .filter(
                (item) =>
                    (quantities[item.id] ?? 0) > 0
            )
            .map((item) => ({
                purchaseOrderItemId: item.id,
                quantity: quantities[item.id] ?? 0,
            })),
    };
}

export function calculateReceiptProgress(
    purchase: PurchaseOrderSummaryResponse
) {
    const ordered = purchase.items.reduce(
        (sum, item) => sum + item.quantity,
        0
    );

    const received = purchase.items.reduce(
        (sum, item) =>
            sum + item.receivedQuantity,
        0
    );

    const remaining = purchase.items.reduce(
        (sum, item) =>
            sum + item.remainingQuantity,
        0
    );

    return {
        ordered,
        received,
        remaining,

        percentage:
            ordered > 0
                ? Math.min(
                    100,
                    Math.round(
                        received / ordered * 100
                    )
                )
                : 0,
    };
}