import type {
    EntityId,
    Decimal,
    ISODateTime,
    LineAmounts,
    OrderAmounts,
} from "./common.types";

import type { PurchaseStatus } from "./enums";

// ===============================
// REQUESTS
// ===============================

export interface PurchaseOrderItemRequest {
    productId: EntityId;
    quantity: number;
    unitPrice: Decimal;
    discountRate: Decimal;
    taxRate: Decimal;
}

export interface PurchaseOrderRequest {
    supplierId: EntityId;
    warehouseId: EntityId;
    items: PurchaseOrderItemRequest[];
}

export interface PurchaseSearchRequest {
    keyword?: string | null;
    status?: PurchaseStatus | null;
    warehouseId?: EntityId | null;
    supplierId?: EntityId | null;
}

// ===============================
// ITEM RESPONSES
// ===============================

export interface PurchaseOrderItemResponse
    extends LineAmounts {
    id: EntityId;
    productId: EntityId;
    productName: string;
    productSku: string;
    quantity: number;
    unitPrice: Decimal;
    discountRate: Decimal;
    taxRate: Decimal;
    receivedQuantity: number;
    remainingQuantity: number;
}

export interface PurchaseOrderItemSummaryResponse {
    id: EntityId;
    productId: EntityId;
    productName: string;
    productSku: string;
    quantity: number;
    receivedQuantity: number;
    remainingQuantity: number;
}

// ===============================
// ORDER RESPONSES
// ===============================

export interface PurchaseOrderResponse
    extends OrderAmounts {
    id: EntityId;
    reference: string;
    warehouseId: EntityId;
    createdById: EntityId;
    supplierId: EntityId;
    status: PurchaseStatus;
    createdAt: ISODateTime;
    confirmedAt: ISODateTime | null;
    cancelledAt: ISODateTime | null;
    version: number;
    items: PurchaseOrderItemResponse[];
}

export interface PurchaseOrderSummaryResponse {
    id: EntityId;
    reference: string;
    warehouseId: EntityId;
    createdById: EntityId;
    supplierId: EntityId;
    status: PurchaseStatus;
    createdAt: ISODateTime;
    confirmedAt: ISODateTime | null;
    cancelledAt: ISODateTime | null;
    version: number;
    items: PurchaseOrderItemSummaryResponse[];
}