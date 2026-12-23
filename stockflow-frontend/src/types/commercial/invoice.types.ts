import type {
    EntityId,
    Decimal,
    ISODateTime,
    Currency,
    LineAmounts,
    OrderAmounts,
} from "./common.types";

import type { PaymentStatus } from "./enums";

// ===============================
// INVOICE SEARCH
// ===============================

export interface InvoiceSearchRequest {
    keyword?: string | null;
    warehouseId?: EntityId | null;
    customerId?: EntityId | null;
}

// ===============================
// INVOICE ITEM
// ===============================

export interface InvoiceItemResponse
    extends LineAmounts {
    id: EntityId;
    productName: string;
    productSku: string;
    quantity: number;
    unitPrice: Decimal;
    discountRate: Decimal;
    taxRate: Decimal;
}

// ===============================
// INVOICE RESPONSE
// ===============================

export interface InvoiceResponse
    extends OrderAmounts {
    id: EntityId;
    invoiceNumber: string;
    salesOrderId: EntityId;
    issuedById: EntityId;
    issuedAt: ISODateTime;

    customerSnapshot: string;
    companySnapshot: string;

    currency: Currency;

    paidAmount: Decimal;
    remainingAmount: Decimal;
    paymentStatus: PaymentStatus;

    items: InvoiceItemResponse[];
}

// ===============================
// CUSTOMER SNAPSHOT
// ===============================

export interface CustomerSnapshot {
    schemaVersion: number;
    code: string;
    name: string;
    taxNumber: string | null;
    address: string | null;
}

// ===============================
// COMPANY SNAPSHOT
// ===============================

export interface CompanySnapshot {
    schemaVersion: number;
    legalName: string;
    taxNumber: string;
    address: string;
    email: string | null;
    phone: string | null;
    currency: Currency;
}