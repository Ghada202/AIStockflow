import type { ReportFilters, ReportKind } from "./reportTypes";

const dayFormatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Tunis", year: "numeric", month: "2-digit", day: "2-digit",
});

export const REPORT_LABELS: Record<ReportKind, string> = {
    PURCHASES: "Purchase orders",
    SALES: "Sales orders",
    INVOICES: "Invoices",
    CUSTOMER_PAYMENTS: "Customer payments",
    SUPPLIER_PAYMENTS: "Supplier payments",
    FINANCIAL: "Financial overview",
};

export const PURCHASE_STATUSES = ["DRAFT", "CONFIRMED", "PARTIALLY_RECEIVED", "RECEIVED", "CANCELLED"] as const;
export const SALE_STATUSES = ["DRAFT", "CONFIRMED", "CANCELLED"] as const;
export const INVOICE_STATUSES = ["UNPAID", "PARTIALLY_PAID", "PAID"] as const;
export const PAYMENT_METHODS = ["CASH", "CARD", "BANK_TRANSFER", "CHEQUE"] as const;

export function isPaymentReport(kind: ReportKind): boolean {
    return kind === "CUSTOMER_PAYMENTS" || kind === "SUPPLIER_PAYMENTS";
}

export function statusOptions(kind: ReportKind): readonly string[] {
    if (kind === "PURCHASES") return PURCHASE_STATUSES;
    if (kind === "SALES") return SALE_STATUSES;
    if (kind === "INVOICES") return INVOICE_STATUSES;
    return [];
}

export function localDate(value: string | Date): string {
    const date = typeof value === "string" ? new Date(value) : value;
    if (!Number.isFinite(date.getTime())) throw new Error("Invalid document date.");
    const parts = dayFormatter.formatToParts(date);
    const get = (type: string) => parts.find(part => part.type === type)?.value;
    return `${get("year")}-${get("month")}-${get("day")}`;
}

export function defaultReportFilters(kind: ReportKind = "PURCHASES", now = new Date()): ReportFilters {
    const today = localDate(now);
    return {
        kind, from: `${today.slice(0, 7)}-01`, to: today,
        keyword: "", warehouseId: "", partnerId: "", status: "", method: "", documentId: "",
    };
}

function validDate(value: string): boolean {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(`${value}T00:00:00Z`);
    return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function parseId(value: string): number | undefined {
    if (!value.trim()) return undefined;
    if (!/^[1-9]\d*$/.test(value.trim())) throw new Error("Identifiers must be positive integers.");
    const id = Number(value.trim());
    if (!Number.isSafeInteger(id)) throw new Error("Identifier exceeds the safe range.");
    return id;
}

export function normalizeFilters(draft: ReportFilters): ReportFilters {
    if (!validDate(draft.from) || !validDate(draft.to) || draft.from > draft.to) {
        throw new Error("Select valid start and end dates.");
    }
    if ((Date.parse(draft.to) - Date.parse(draft.from)) / 86_400_000 > 365) {
        throw new Error("Select at most 366 calendar days.");
    }
    const payments = isPaymentReport(draft.kind);
    const financial = draft.kind === "FINANCIAL";
    const result = {
        ...draft,
        keyword: financial ? "" : draft.keyword.trim(),
        warehouseId: draft.warehouseId.trim(),
        partnerId: financial ? "" : draft.partnerId.trim(),
        status: statusOptions(draft.kind).includes(draft.status) ? draft.status : "",
        method: payments && PAYMENT_METHODS.some(method => method === draft.method) ? draft.method : "",
        documentId: payments ? draft.documentId.trim() : "",
    };
    if (result.keyword.length > 100) throw new Error("Search keywords may contain at most 100 characters.");
    parseId(result.warehouseId);
    parseId(result.partnerId);
    parseId(result.documentId);
    if (result.documentId && (result.keyword || result.warehouseId || result.partnerId)) {
        throw new Error("A payment document ID cannot be combined with document search, warehouse or partner filters.");
    }
    return result;
}

/** Inclusive date filtering in Tunisia, even at UTC midnight. */
export function withinDates(value: string | null, filters: Pick<ReportFilters, "from" | "to">): boolean {
    if (value === null) return false;
    const day = localDate(value);
    return day >= filters.from && day <= filters.to;
}

export function monthsBetween(from: string, to: string): string[] {
    const start = new Date(`${from.slice(0, 7)}-01T00:00:00Z`);
    const end = to.slice(0, 7);
    const months: string[] = [];
    while (start.toISOString().slice(0, 7) <= end) {
        months.push(start.toISOString().slice(0, 7));
        start.setUTCMonth(start.getUTCMonth() + 1);
    }
    return months;
}
