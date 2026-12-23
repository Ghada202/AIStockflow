import type {
    CustomerSearchParams,
    CustomerSummarySearchParams,
    PurchaseOrderSearchParams,
    SalesOrderSearchParams,
    InvoiceSearchParams,
} from "../../api/commercial";

const ROOT = ["commercial"] as const;

export const commercialKeys = {
    all: ROOT,

    customers: {
        all: [...ROOT, "customers"] as const,

        lists: () =>
            [...ROOT, "customers", "list"] as const,

        list: (params?: CustomerSearchParams) =>
            [...ROOT, "customers", "list", params ?? {}] as const,

        summaries: (params?: CustomerSummarySearchParams) =>
            [...ROOT, "customers", "summaries", params ?? {}] as const,

        detail: (id: number) =>
            [...ROOT, "customers", "detail", id] as const,

        summary: (id: number) =>
            [...ROOT, "customers", "summary", id] as const,
    },

    companySettings: {
        all: [...ROOT, "company-settings"] as const,
    },

    purchases: {
        all: [...ROOT, "purchases"] as const,

        list: (params?: PurchaseOrderSearchParams) =>
            [...ROOT, "purchases", "list", params ?? {}] as const,

        summaries: (params?: PurchaseOrderSearchParams) =>
            [...ROOT, "purchases", "summaries", params ?? {}] as const,

        detail: (id: number) =>
            [...ROOT, "purchases", "detail", id] as const,

        summary: (id: number) =>
            [...ROOT, "purchases", "summary", id] as const,
    },

    receipts: {
        all: [...ROOT, "receipts"] as const,

        byPurchase: (purchaseId: number) =>
            [...ROOT, "receipts", "purchase", purchaseId] as const,

        detail: (id: number) =>
            [...ROOT, "receipts", "detail", id] as const,
    },

    sales: {
        all: [...ROOT, "sales"] as const,

        list: (params?: SalesOrderSearchParams) =>
            [...ROOT, "sales", "list", params ?? {}] as const,

        detail: (id: number) =>
            [...ROOT, "sales", "detail", id] as const,
    },

    salesManagement: {
        all: [...ROOT, "sales-management"] as const,

        list: (params?: SalesOrderSearchParams) =>
            [...ROOT, "sales-management", "list", params ?? {}] as const,

        detail: (id: number) =>
            [...ROOT, "sales-management", "detail", id] as const,
    },

    invoices: {
        all: [...ROOT, "invoices"] as const,

        list: (params?: InvoiceSearchParams) =>
            [...ROOT, "invoices", "list", params ?? {}] as const,

        detail: (id: number) =>
            [...ROOT, "invoices", "detail", id] as const,

        bySale: (saleId: number) =>
            [...ROOT, "invoices", "sale", saleId] as const,
    },

    payments: {
        all: [...ROOT, "payments"] as const,

        byInvoice: (invoiceId: number) =>
            [...ROOT, "payments", "invoice", invoiceId] as const,

        byPurchase: (purchaseId: number) =>
            [...ROOT, "payments", "purchase", purchaseId] as const,

        detail: (id: number) =>
            [...ROOT, "payments", "detail", id] as const,

        invoicePayment: (id: number) =>
            [...ROOT, "payments", "invoice-payment", id] as const,
    },
};