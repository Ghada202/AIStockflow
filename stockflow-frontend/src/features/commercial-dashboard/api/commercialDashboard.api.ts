import { api } from "../../../api/client";

import type {
    CommittedPurchase, DashboardData, DashboardPeriod, InvoiceSummary, PageResponse,
    PurchaseDetail, PurchaseSummary, SaleManagement, SaleSummary, SupplierKpis, SupplierPayment,
} from "../utils/dashboardTypes";
import { calculateFinance, calculateOperations, calculateSupplierBalances } from "../utils/dashboardMetrics";
import { readAllPages } from "../utils/dashboardPagination";

export const MAX_SUPPLIER_HISTORIES = 200;
const MAX_CONCURRENT_HISTORIES = 5;

async function getAll<T>(
    path: string,
    getId: (item: T) => number,
    signal: AbortSignal,
): Promise<T[]> {
    return readAllPages(
        async (page, size) => {
            const { data } = await api.get<PageResponse<T>>(path, {
                params: { page, size },
                signal,
            });
            return data;
        },
        getId,
        signal,
    );
}

/**
 * No new backend endpoint. The caller chooses the appropriate existing
 * endpoint based on explicit frontend permissions. Backend remains authoritative.
 */
export async function fetchCommercialDashboard(
    period: DashboardPeriod,
    financialAccess: boolean,
    signal: AbortSignal,
): Promise<DashboardData> {
    if (financialAccess) {
        const [purchases, managedSales, invoices] = await Promise.all([
            getAll<PurchaseDetail>("/purchase-orders", item => item.id, signal),
            getAll<SaleManagement>("/sales-orders/management", item => item.sale.id, signal),
            getAll<InvoiceSummary>("/invoices", item => item.id, signal),
        ]);

        return {
            operations: calculateOperations(purchases, managedSales.map(row => row.sale), invoices, period),
            finance: calculateFinance(purchases, managedSales, invoices, period),
            loadedAt: new Date().toISOString(),
        };
    }

    const [purchases, sales, invoices] = await Promise.all([
        getAll<PurchaseSummary>("/purchase-orders/summaries", item => item.id, signal),
        getAll<SaleSummary>("/sales-orders", item => item.id, signal),
        getAll<InvoiceSummary>("/invoices", item => item.id, signal),
    ]);

    // Raw invoices/sales are accessible to ALL in V6. Only operational
    // aggregates, never financial amounts, are retained by this query.
    return {
        operations: calculateOperations(purchases, sales, invoices, period),
        finance: null,
        loadedAt: new Date().toISOString(),
    };
}

/** PurchaseOrderResponse has no paidAmount or remainingAmount in V6. */
export async function fetchSupplierBalances(
    purchases: CommittedPurchase[],
    signal: AbortSignal,
): Promise<SupplierKpis> {
    if (purchases.length > MAX_SUPPLIER_HISTORIES) {
        throw new Error("Too many supplier histories. Select a shorter period.");
    }
    const histories = new Map<number, SupplierPayment[]>();

    // Fixed batches cap concurrent requests. No partial balance is published.
    for (let offset = 0; offset < purchases.length; offset += MAX_CONCURRENT_HISTORIES) {
        if (signal.aborted) throw new DOMException("Dashboard request cancelled.", "AbortError");
        const batch = purchases.slice(offset, offset + MAX_CONCURRENT_HISTORIES);
        await Promise.all(batch.map(async purchase => {
            const { data } = await api.get<SupplierPayment[]>(
                `/purchase-orders/${purchase.id}/payments`,
                { signal },
            );
            if (!Array.isArray(data)) throw new Error("Unexpected supplier payment response.");
            histories.set(purchase.id, data);
        }));
    }

    return calculateSupplierBalances(purchases, histories);
}
