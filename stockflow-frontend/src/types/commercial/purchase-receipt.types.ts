import type {
    EntityId,
    ISODateTime,
} from "./common.types";

// ===============================
// REQUESTS
// ===============================

export interface PurchaseReceiptItemRequest {
    purchaseOrderItemId: EntityId;
    quantity: number;
}

export interface PurchaseReceiptRequest {
    requestKey: string;
    items: PurchaseReceiptItemRequest[];
}

// ===============================
// RESPONSES
// ===============================

export interface PurchaseReceiptItemResponse {
    id: EntityId;
    purchaseOrderItemId: EntityId;
    productId: EntityId;
    productName: string;
    productSku: string;
    quantity: number;
}

export interface PurchaseReceiptResponse {
    id: EntityId;
    reference: string;
    purchaseOrderId: EntityId;
    warehouseId: EntityId;
    receivedById: EntityId;
    receivedAt: ISODateTime;
    items: PurchaseReceiptItemResponse[];
}