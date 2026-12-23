/** Narrow projections of the existing V6 Java response DTOs. */
export type PurchaseStatus = "DRAFT" | "CONFIRMED" | "PARTIALLY_RECEIVED" | "RECEIVED" | "CANCELLED";
export type SalesStatus = "DRAFT" | "CONFIRMED" | "CANCELLED";
export type PaymentStatus = "UNPAID" | "PARTIALLY_PAID" | "PAID";
export type WireMoney = number | string;
export type PeriodMonths = 3 | 6 | 12;

export interface PurchaseSummary {
    id: number;
    status: PurchaseStatus;
    createdAt: string;
    confirmedAt: string | null;
}

export interface PurchaseDetail extends PurchaseSummary {
    totalTtc: WireMoney;
}

export interface SaleSummary {
    id: number;
    status: SalesStatus;
    createdAt: string;
    confirmedAt: string | null;
}

export interface SaleManagement {
    sale: SaleSummary;
    grossProfit: WireMoney | null;
}

export interface InvoiceSummary {
    id: number;
    issuedAt: string;
    currency: string;
    totalHt: WireMoney;
    totalTtc: WireMoney;
    paidAmount: WireMoney;
    remainingAmount: WireMoney;
    paymentStatus: PaymentStatus;
}

export interface SupplierPayment {
    id: number;
    purchaseOrderId: number | null;
    amount: WireMoney;
}

export interface PageResponse<T> {
    content: T[];
    number: number;
    totalPages: number;
    totalElements: number;
    last: boolean;
}

export interface DashboardPeriod {
    months: string[];
    startMonth: string;
    endMonth: string;
}

export interface MonthlyActivity {
    month: string;
    purchaseOrders: number;
    salesOrders: number;
    invoiceCount: number;
}

export interface OperationalKpis {
    purchaseOrders: number;
    pendingReceipts: number;
    receivedOrders: number;
    confirmedSales: number;
    salesOrders: number;
    draftSales: number;
    invoices: number;
    unpaidInvoices: number;
    partiallyPaidInvoices: number;
    paidInvoices: number;
    monthly: MonthlyActivity[];
}

export interface MonthlyFinance {
    month: string;
    invoicedTtc: number;
    purchaseCommitmentsTtc: number;
}

export interface CommittedPurchase {
    id: number;
    totalMillimes: number;
}

/** All monetary values below are integer millimes, not TND floats. */
export interface FinancialKpis {
    invoicedHt: number;
    invoicedTtc: number;
    customerPaid: number;
    customerOutstanding: number;
    purchaseCommitments: number;
    grossProfit: number | null;
    grossProfitMissing: number;
    committedPurchases: CommittedPurchase[];
    monthly: MonthlyFinance[];
}

export interface DashboardData {
    operations: OperationalKpis;
    finance: FinancialKpis | null;
    loadedAt: string;
}

export interface SupplierKpis {
    paid: number;
    outstanding: number;
    purchaseCount: number;
}
