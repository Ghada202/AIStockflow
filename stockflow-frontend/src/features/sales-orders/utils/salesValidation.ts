import type {
    SalesOrderRequest,
    SalesOrderItemRequest,
    SalesOrderResponse,
} from "../../../types/commercial";

export type SalesFormErrors =
    Record<string, string>;

export interface SalesOption {
    id: number;
    name: string;
}

export interface SalesStockOption {
    productId: number;
    availableQuantity: number;
}

export function createEmptySalesItem():
    SalesOrderItemRequest {
    return {
        productId: 0,
        quantity: 1,
    };
}

export function createEmptySale():
    SalesOrderRequest {
    return {
        customerId: 0,
        warehouseId: 0,
        items: [createEmptySalesItem()],
    };
}

export function validateSale(
    request: SalesOrderRequest
): SalesFormErrors {
    const errors: SalesFormErrors = {};

    if (
        !Number.isSafeInteger(request.customerId) ||
        request.customerId <= 0
    ) {
        errors.customerId = "Select a customer.";
    }

    if (
        !Number.isSafeInteger(request.warehouseId) ||
        request.warehouseId <= 0
    ) {
        errors.warehouseId = "Select a warehouse.";
    }

    if (
        request.items.length === 0 ||
        request.items.length > 200
    ) {
        errors.items =
            "A sales order must contain 1 to 200 items.";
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
        } else if (
            productIds.has(item.productId)
        ) {
            errors[`${prefix}.productId`] =
                "Product already selected.";
        }

        productIds.add(item.productId);

        if (
            !Number.isInteger(item.quantity) ||
            item.quantity <= 0 ||
            item.quantity > 2147483647
        ) {
            errors[`${prefix}.quantity`] =
                "Enter a valid positive quantity.";
        }
    });

    return errors;
}

export function canModifySale(
    sale: SalesOrderResponse,
    canManage: boolean,
    currentUserId: number
): boolean {
    return (
        sale.status === "DRAFT" &&
        (
            canManage ||
            sale.createdById === currentUserId
        )
    );
}

export function formatSalesMoney(
    value: number
): string {
    return new Intl.NumberFormat("fr-TN", {
        style: "currency",
        currency: "TND",
        minimumFractionDigits: 3,
        maximumFractionDigits: 3,
    }).format(value);
}