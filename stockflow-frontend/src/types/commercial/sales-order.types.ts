import type {
    EntityId,
    Decimal,
    ISODateTime,
    LineAmounts,
    OrderAmounts,
} from "./common.types";

import type { SalesStatus } from "./enums";

// ===============================
// REQUESTS
// ===============================

export interface SalesOrderItemRequest {
    productId: EntityId;
    quantity: number;
}

export interface SalesOrderRequest {
    customerId: EntityId;
    warehouseId: EntityId;
    items: SalesOrderItemRequest[];
}

export interface SalesSearchRequest {
    keyword?: string | null;
    status?: SalesStatus | null;
    warehouseId?: EntityId | null;
    customerId?: EntityId | null;
}

// ===============================
// RESPONSES
// ===============================

export interface SalesOrderItemResponse
    extends LineAmounts {
    id: EntityId;
    productId: EntityId;
    productName: string;
    productSku: string;
    quantity: number;
    unitPrice: Decimal;
    discountRate: Decimal;
    taxRate: Decimal;
}

export interface SalesOrderResponse
    extends OrderAmounts {
    id: EntityId;
    reference: string;
    warehouseId: EntityId;
    createdById: EntityId;
    customerId: EntityId;
    status: SalesStatus;
    createdAt: ISODateTime;
    confirmedAt: ISODateTime | null;
    cancelledAt: ISODateTime | null;
    version: number;
    invoiceId: EntityId | null;
    items: SalesOrderItemResponse[];
}