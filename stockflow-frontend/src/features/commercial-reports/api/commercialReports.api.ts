import { api } from "../../../api/client";
import { readAllPages } from "../../commercial-dashboard/utils/dashboardPagination";
import type { PageResponse } from "../../commercial-dashboard/utils/dashboardTypes";
import { isCommitted } from "../../commercial-dashboard/utils/dashboardMetrics";

import type {
    InvoiceReportDetail, PaymentReportDetail, PurchaseReportDetail, PurchaseReportSummary,
    ReportFilters, ReportResult, SaleReportManagement, SaleReportSummary,
} from "../utils/reportTypes";
import { normalizeFilters, parseId, withinDates } from "../utils/reportFilters";
import {
    buildFinancialReport, buildInvoiceReport, buildPaymentReport, buildPurchaseReport, buildSalesReport,
} from "../utils/reportRows";

export const MAX_PAYMENT_DOCUMENTS = 200;
const HISTORY_CONCURRENCY = 5;
const MAX_PAYMENT_ROWS = 10000;
type Params = Record<string, string | number>;

export interface ReportAuthority {
    canFinance: boolean;
    canSupplierPayments: boolean;
}

function documentParams(filters: ReportFilters, partner?: "customerId" | "supplierId", status = false): Params {
    const params: Params = {};
    const warehouse = parseId(filters.warehouseId);
    const partnerId = parseId(filters.partnerId);
    if (warehouse !== undefined) params.warehouseId = warehouse;
    if (partner && partnerId !== undefined) params[partner] = partnerId;
    if (filters.keyword) params.keyword = filters.keyword;
    if (status && filters.status) params.status = filters.status;
    return params;
}

async function getAll<T>(path: string, params: Params, id: (row: T) => number, signal: AbortSignal): Promise<T[]> {
    return readAllPages(async (page, size) => {
        const { data } = await api.get<PageResponse<T>>(path, { params: { ...params, page, size }, signal });
        return data;
    }, id, signal);
}

async function fetchPaymentRows(filters: ReportFilters, supplier: boolean, signal: AbortSignal): Promise<PaymentReportDetail[]> {
    const documentId = parseId(filters.documentId);
    let ids: number[];
    if (documentId !== undefined) {
        ids = [documentId];
    } else if (supplier) {
        const purchases = await getAll<PurchaseReportSummary>(
            "/purchase-orders/summaries", documentParams(filters, "supplierId"), row => row.id, signal,
        );
        ids = purchases.filter(isCommitted).map(row => row.id);
    } else {
        const invoices = await getAll<InvoiceReportDetail>(
            "/invoices", documentParams(filters, "customerId"), row => row.id, signal,
        );
        ids = invoices.map(row => row.id);
    }

    // A payment during the selected dates can belong to an older document.
    // Do NOT filter the candidate invoice/order creation date.
    if (ids.length > MAX_PAYMENT_DOCUMENTS) {
        throw new Error(`Payment report requires more than ${MAX_PAYMENT_DOCUMENTS} document histories. Filter by document ID, warehouse, partner or document keyword.`);
    }

    const rows: PaymentReportDetail[] = [];
    const seen = new Set<number>();

    for (let offset = 0; offset < ids.length; offset += HISTORY_CONCURRENCY) {
        if (signal.aborted) throw new DOMException("Report cancelled.", "AbortError");
        const batch = ids.slice(offset, offset + HISTORY_CONCURRENCY);
        const histories = await Promise.all(batch.map(async id => {
            const base = supplier ? "/purchase-orders" : "/invoices";
            const { data } = await api.get<PaymentReportDetail[]>(`${base}/${id}/payments`, { signal });
            if (!Array.isArray(data)) throw new Error("Unexpected payment history.");
            return { id, payments: data };
        }));

        for (const history of histories) {
            for (const payment of history.payments) {
                const owner = supplier ? payment.purchaseOrderId : payment.invoiceId;
                if (owner !== history.id || !Number.isSafeInteger(payment.id) || payment.id <= 0 || seen.has(payment.id)) {
                    throw new Error("Inconsistent payment history. Refresh the report.");
                }
                seen.add(payment.id);
                if (withinDates(payment.paidAt, filters) && (!filters.method || payment.method === filters.method)) {
                    rows.push(payment);
                    if (rows.length > MAX_PAYMENT_ROWS) throw new Error("Report limit reached (10,000 payments). Narrow the filters.");
                }
            }
        }
    }

    return rows;
}

/** Uses only existing V6 GET endpoints. Caller must supply authority from Auth. */
export async function fetchCommercialReport(
    input: ReportFilters, authority: ReportAuthority, signal: AbortSignal,
): Promise<ReportResult> {
    const filters = normalizeFilters(input);
    const finance = authority.canFinance;

    switch (filters.kind) {
        case "PURCHASES": {
            const params = documentParams(filters, "supplierId", true);
            const rows = finance
                ? await getAll<PurchaseReportDetail>("/purchase-orders", params, row => row.id, signal)
                : await getAll<PurchaseReportSummary>("/purchase-orders/summaries", params, row => row.id, signal);
            return buildPurchaseReport(rows, filters, finance);
        }
        case "SALES": {
            const params = documentParams(filters, "customerId", true);
            if (finance) {
                const managed = await getAll<SaleReportManagement>("/sales-orders/management", params, row => row.sale.id, signal);
                return buildSalesReport(managed.map(row => row.sale), managed, filters, true);
            }
            const rows = await getAll<SaleReportSummary>("/sales-orders", params, row => row.id, signal);
            return buildSalesReport(rows, null, filters, false);
        }
        case "INVOICES": {
            const rows = await getAll<InvoiceReportDetail>(
                "/invoices", documentParams(filters, "customerId"), row => row.id, signal,
            );
            return buildInvoiceReport(rows, filters, finance);
        }
        case "CUSTOMER_PAYMENTS": {
            const rows = await fetchPaymentRows(filters, false, signal);
            return buildPaymentReport(rows, filters, finance);
        }
        case "SUPPLIER_PAYMENTS": {
            if (!finance || !authority.canSupplierPayments) throw new Error("Supplier report access denied.");
            const rows = await fetchPaymentRows(filters, true, signal);
            return buildPaymentReport(rows, filters, true);
        }
        case "FINANCIAL": {
            if (!finance) throw new Error("Financial report access denied.");
            const params = documentParams(filters);
            const [purchases, sales, invoices] = await Promise.all([
                getAll<PurchaseReportDetail>("/purchase-orders", params, row => row.id, signal),
                getAll<SaleReportManagement>("/sales-orders/management", params, row => row.sale.id, signal),
                getAll<InvoiceReportDetail>("/invoices", params, row => row.id, signal),
            ]);
            return buildFinancialReport(purchases, sales, invoices, filters);
        }
    }
}
