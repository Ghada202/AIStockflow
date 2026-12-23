import type {
    EntityId,
    Decimal,
    ISODateTime,
} from "./common.types";

import type { PaymentMethod } from "./enums";

// ===============================
// INVOICE PAYMENT REQUEST
// ===============================

export interface InvoicePaymentRequest {
    requestKey: string;
    amount: Decimal;
    method: PaymentMethod;
    reference?: string | null;
}

// ===============================
// PURCHASE PAYMENT REQUEST
// ===============================

export interface PurchasePaymentRequest {
    requestKey: string;
    amount: Decimal;
    method: PaymentMethod;
    reference?: string | null;
}

// ===============================
// INVOICE PAYMENT RESPONSE
// ===============================

export interface InvoicePaymentResponse {
    id: EntityId;
    invoiceId: EntityId;
    recordedById: EntityId;
    amount: Decimal;
    method: PaymentMethod;
    paidAt: ISODateTime;
    reference: string | null;
}

// ===============================
// GENERAL PAYMENT RESPONSE
// ===============================

export interface PaymentResponse {
    id: EntityId;
    invoiceId: EntityId | null;
    purchaseOrderId: EntityId | null;
    recordedById: EntityId;
    amount: Decimal;
    method: PaymentMethod;
    paidAt: ISODateTime;
    reference: string | null;
}