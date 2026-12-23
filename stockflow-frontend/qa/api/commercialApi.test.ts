import { beforeEach, describe, expect, it, vi } from "vitest";

const http = vi.hoisted(() => ({ get: vi.fn() }));
vi.mock("../../src/api/client", () => ({ api: http }));

import {
    fetchCommercialDashboard, fetchSupplierBalances, MAX_SUPPLIER_HISTORIES,
} from "../../src/features/commercial-dashboard/api/commercialDashboard.api";
import { makePeriod } from "../../src/features/commercial-dashboard/utils/dashboardMetrics";
import { fetchCommercialReport } from "../../src/features/commercial-reports/api/commercialReports.api";
import type { ReportFilters } from "../../src/features/commercial-reports/utils/reportTypes";
import { makeCommercialFixtures, paginated } from "../fixtures/commercialFixtures";

const fixture = makeCommercialFixtures();
const signal = () => new AbortController().signal;
const employee = { canFinance: false, canSupplierPayments: false };
const management = { canFinance: true, canSupplierPayments: true };
const period = makePeriod(3, new Date("2026-12-16T12:00:00Z"));

function filters(kind: ReportFilters["kind"], overrides: Partial<ReportFilters> = {}): ReportFilters {
    return {
        kind, from: "2026-12-01", to: "2026-12-31", keyword: "", warehouseId: "",
        partnerId: "", status: "", method: "", documentId: "", ...overrides,
    };
}

interface RequestConfig {
    params?: { page?: number; size?: number };
    signal?: AbortSignal;
}

function mockDefaultGet(path: string, config?: RequestConfig) {
    const page = config?.params?.page ?? 0;
    const size = config?.params?.size ?? 100;
    if (path === "/purchase-orders" || path === "/purchase-orders/summaries") {
        return Promise.resolve({ data: paginated([fixture.purchase], page, size) });
    }
    if (path === "/sales-orders/management") {
        return Promise.resolve({ data: paginated([{ sale: fixture.sale, grossProfit: 40 }], page, size) });
    }
    if (path === "/sales-orders") return Promise.resolve({ data: paginated([fixture.sale], page, size) });
    if (path === "/invoices") return Promise.resolve({ data: paginated([fixture.invoice], page, size) });
    if (path === "/purchase-orders/11/payments") return Promise.resolve({ data: [fixture.purchasePayment] });
    if (path === "/invoices/33/payments") return Promise.resolve({ data: [fixture.invoicePayment] });
    return Promise.reject(new Error(`Unexpected API path: ${path}`));
}

beforeEach(() => {
    http.get.mockReset();
    http.get.mockImplementation(mockDefaultGet);
});

describe("Commercial dashboard HTTP contracts (mocked Axios)", () => {
    it("uses only safe purchase/sale endpoints for employee and retains no finance", async () => {
        const result = await fetchCommercialDashboard(period, false, signal());
        expect(result.finance).toBeNull();
        expect(result.operations.purchaseOrders).toBe(1);
        expect(http.get.mock.calls.map(call => call[0])).toEqual([
            "/purchase-orders/summaries", "/sales-orders", "/invoices",
        ]);
    });

    it("uses management endpoints and computes authoritative invoice balances", async () => {
        const result = await fetchCommercialDashboard(period, true, signal());
        expect(result.finance).toMatchObject({
            invoicedTtc: 238000, customerPaid: 100000, customerOutstanding: 138000,
            purchaseCommitments: 119000, grossProfit: 40000,
        });
        expect(http.get.mock.calls.map(call => call[0])).toEqual([
            "/purchase-orders", "/sales-orders/management", "/invoices",
        ]);
    });

    it("loads supplier histories and calculates millime balance", async () => {
        const result = await fetchSupplierBalances([{ id: 11, totalMillimes: 119000 }], signal());
        expect(result).toEqual({ purchaseCount: 1, paid: 30125, outstanding: 88875 });
        expect(http.get).toHaveBeenCalledWith("/purchase-orders/11/payments", expect.objectContaining({ signal: expect.anything() }));
    });

    it("refuses more than the maximum supplier histories without making requests", async () => {
        const rows = Array.from({ length: MAX_SUPPLIER_HISTORIES + 1 }, (_, i) => ({ id: i + 1, totalMillimes: 1000 }));
        await expect(fetchSupplierBalances(rows, signal())).rejects.toThrow(/Too many/);
        expect(http.get).not.toHaveBeenCalled();
    });

    it("surfaces supplier-history failures rather than returning partial money", async () => {
        http.get.mockRejectedValueOnce(new Error("Network unavailable"));
        await expect(fetchSupplierBalances([{ id: 11, totalMillimes: 119000 }], signal())).rejects.toThrow("Network unavailable");
    });
});

describe("Commercial reports HTTP contracts (mocked Axios)", () => {
    it("sends supported filters and employee-safe purchase endpoint", async () => {
        const result = await fetchCommercialReport(filters("PURCHASES", {
            warehouseId: "1", partnerId: "2", status: "CONFIRMED", keyword: "PO-QA",
        }), employee, signal());
        expect(http.get).toHaveBeenCalledWith("/purchase-orders/summaries", expect.objectContaining({
            params: { warehouseId: 1, supplierId: 2, status: "CONFIRMED", keyword: "PO-QA", page: 0, size: 100 },
            signal: expect.anything(),
        }));
        expect(result.rows).toHaveLength(1);
        expect(result.rows[0]?.cells).not.toHaveProperty("ttc");
    });

    it("reads all pages instead of exporting only the first 100 purchases", async () => {
        const documents = Array.from({ length: 205 }, (_, i) => ({
            ...fixture.purchase, id: i + 1, reference: `PO-QA-${i + 1}`,
        }));
        http.get.mockImplementation((path: string, config?: RequestConfig) => {
            expect(path).toBe("/purchase-orders/summaries");
            return Promise.resolve({ data: paginated(documents, config?.params?.page, config?.params?.size) });
        });
        const result = await fetchCommercialReport(filters("PURCHASES"), employee, signal());
        expect(result.rows).toHaveLength(205);
        expect(http.get).toHaveBeenCalledTimes(3);
    });

    it("does not request management documents or payments for forbidden report kinds", async () => {
        await expect(fetchCommercialReport(filters("FINANCIAL"), employee, signal())).rejects.toThrow(/denied/);
        await expect(fetchCommercialReport(filters("SUPPLIER_PAYMENTS"), employee, signal())).rejects.toThrow(/denied/);
        expect(http.get).not.toHaveBeenCalled();
    });

    it("uses direct invoice ID without fetching candidate invoice pages", async () => {
        const data = await fetchCommercialReport(filters("CUSTOMER_PAYMENTS", { documentId: "33" }), employee, signal());
        expect(http.get.mock.calls.map(call => call[0])).toEqual(["/invoices/33/payments"]);
        expect(data.rows).toHaveLength(1);
        expect(data.rows[0]?.cells).not.toHaveProperty("amount");
    });

    it("finds recent payments on older invoices and uses payment date", async () => {
        http.get.mockImplementation((path: string, config?: RequestConfig) => {
            if (path === "/invoices") return Promise.resolve({
                data: paginated([{ ...fixture.invoice, issuedAt: "2025-01-01T12:00:00Z" }]),
            });
            return mockDefaultGet(path, config);
        });
        const result = await fetchCommercialReport(filters("CUSTOMER_PAYMENTS"), management, signal());
        expect(result.rows[0]?.cells.amount).toBe(100000);
        expect(http.get.mock.calls.map(call => call[0])).toEqual(["/invoices", "/invoices/33/payments"]);
    });

    it("returns an error for inconsistent payment ownership", async () => {
        http.get.mockResolvedValueOnce({ data: [{ ...fixture.invoicePayment, invoiceId: 999 }] });
        await expect(fetchCommercialReport(filters("CUSTOMER_PAYMENTS", { documentId: "33" }), management, signal()))
            .rejects.toThrow(/Inconsistent payment/);
    });

    it("rejects a report if a later page fails instead of leaking partial rows", async () => {
        const docs = Array.from({ length: 101 }, (_, i) => ({ ...fixture.purchase, id: i + 1 }));
        http.get.mockResolvedValueOnce({ data: paginated(docs, 0, 100) })
            .mockRejectedValueOnce(new Error("Second page failed"));
        await expect(fetchCommercialReport(filters("PURCHASES"), employee, signal())).rejects.toThrow("Second page failed");
        expect(http.get).toHaveBeenCalledTimes(2);
    });

    it("cancels an already-aborted request without sending list requests", async () => {
        const controller = new AbortController();
        controller.abort();
        await expect(fetchCommercialReport(filters("PURCHASES"), employee, controller.signal)).rejects.toMatchObject({ name: "AbortError" });
        expect(http.get).not.toHaveBeenCalled();
    });
});
