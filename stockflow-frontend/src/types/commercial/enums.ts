export const DocumentType = {
    PURCHASE_ORDER: "PURCHASE_ORDER",
    PURCHASE_RECEIPT: "PURCHASE_RECEIPT",
    SALES_ORDER: "SALES_ORDER",
    INVOICE: "INVOICE",
} as const;

export type DocumentType =
    (typeof DocumentType)[keyof typeof DocumentType];

export const PaymentMethod = {
    CASH: "CASH",
    CARD: "CARD",
    BANK_TRANSFER: "BANK_TRANSFER",
    CHEQUE: "CHEQUE",
} as const;

export type PaymentMethod =
    (typeof PaymentMethod)[keyof typeof PaymentMethod];

export const PaymentStatus = {
    UNPAID: "UNPAID",
    PARTIALLY_PAID: "PARTIALLY_PAID",
    PAID: "PAID",
} as const;

export type PaymentStatus =
    (typeof PaymentStatus)[keyof typeof PaymentStatus];

export const PurchaseStatus = {
    DRAFT: "DRAFT",
    CONFIRMED: "CONFIRMED",
    PARTIALLY_RECEIVED: "PARTIALLY_RECEIVED",
    RECEIVED: "RECEIVED",
    CANCELLED: "CANCELLED",
} as const;

export type PurchaseStatus =
    (typeof PurchaseStatus)[keyof typeof PurchaseStatus];

export const SalesStatus = {
    DRAFT: "DRAFT",
    CONFIRMED: "CONFIRMED",
    CANCELLED: "CANCELLED",
} as const;

export type SalesStatus =
    (typeof SalesStatus)[keyof typeof SalesStatus];