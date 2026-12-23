import type {
    InvoiceSummary, PurchaseDetail, PurchaseSummary, SaleManagement, SaleSummary, WireMoney,
} from "../../commercial-dashboard/utils/dashboardTypes";

export const REPORT_KINDS = [
    "PURCHASES", "SALES", "INVOICES", "CUSTOMER_PAYMENTS", "SUPPLIER_PAYMENTS", "FINANCIAL",
] as const;
export type ReportKind = typeof REPORT_KINDS[number];
export type ReportCell = string | number | null;
export type ColumnKind = "text" | "integer" | "money";

export interface ReportColumn {
    key: string;
    label: string;
    kind: ColumnKind;
    total?: boolean;
}

export interface ReportRow {
    id: string;
    cells: Record<string, ReportCell>;
}

export interface ReportResult {
    kind: ReportKind;
    columns: ReportColumn[];
    rows: ReportRow[];
    loadedAt: string;
    description: string;
}

export interface ReportFilters {
    kind: ReportKind;
    from: string;
    to: string;
    keyword: string;
    warehouseId: string;
    partnerId: string;
    status: string;
    method: string;
    documentId: string;
}

export interface PurchaseReportSummary extends PurchaseSummary {
    reference: string;
    warehouseId: number;
    supplierId: number;
    items: Array<{ quantity: number; receivedQuantity: number; remainingQuantity: number }>;
}

export type PurchaseReportDetail = PurchaseReportSummary & PurchaseDetail & {
    totalHt: WireMoney;
    totalTax: WireMoney;
};

export interface SaleReportSummary extends SaleSummary {
    reference: string;
    warehouseId: number;
    customerId: number;
    invoiceId: number | null;
    totalHt: WireMoney;
    totalTax: WireMoney;
    totalTtc: WireMoney;
}

export type SaleReportManagement = Omit<SaleManagement, "sale"> & {
    sale: SaleReportSummary;
};

export interface InvoiceReportDetail extends InvoiceSummary {
    invoiceNumber: string;
    salesOrderId: number;
    totalTax: WireMoney;
}

export interface PaymentReportDetail {
    id: number;
    invoiceId?: number | null;
    purchaseOrderId?: number | null;
    amount: WireMoney;
    method: string;
    paidAt: string;
}
