import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import {
    makePeriod, monthKey, toMillimes, addMoney, formatTnd,
    calculateOperations, calculateFinance, calculateSupplierBalances,
} from "../../src/features/commercial-dashboard/utils/dashboardMetrics.ts";
import { readAllPages } from "../../src/features/commercial-dashboard/utils/dashboardPagination.ts";
import { PERMISSIONS as P, ROLES, hasPermission } from "../../src/config/permissions.ts";

const period = makePeriod(3, new Date("2026-12-16T12:00:00Z"));
const october = "2026-10-01T02:00:00Z";
const november = "2026-11-15T12:00:00Z";
const september = "2026-09-01T00:00:00Z";
const purchase = (id, status, createdAt, confirmedAt, totalTtc) => ({ id, status, createdAt, confirmedAt, totalTtc });
const sale = (id, status, createdAt, confirmedAt) => ({ id, status, createdAt, confirmedAt });
const invoice = (id, issuedAt, totalHt, totalTtc, paidAmount, remainingAmount, paymentStatus) => ({
    id, issuedAt, currency: "TND", totalHt, totalTtc, paidAmount, remainingAmount, paymentStatus,
});
const purchases = [
    purchase(1, "CONFIRMED", october, november, "100.125"),
    purchase(2, "DRAFT", october, null, 50),
    purchase(3, "RECEIVED", september, october, 200),
    purchase(4, "CANCELLED", november, null, 78),
];
const sales = [
    { sale: sale(1, "CONFIRMED", october, october), grossProfit: "9.125" },
    { sale: sale(2, "DRAFT", november, null), grossProfit: null },
    { sale: sale(3, "CONFIRMED", september, september), grossProfit: 20 },
    { sale: sale(4, "CONFIRMED", november, november), grossProfit: "-1.125" },
];
const invoices = [
    invoice(1, october, 100, 119, 70, 49, "PARTIALLY_PAID"),
    invoice(2, november, 50, 59.5, 59.5, 0, "PAID"),
    invoice(3, september, 10, 11.9, 0, 11.9, "UNPAID"),
];

test("period uses Tunisia month boundaries and includes current month", () => {
    assert.deepEqual(period.months, ["2026-10", "2026-11", "2026-12"]);
    assert.equal(monthKey("2026-09-30T23:30:00Z"), "2026-10");
    assert.deepEqual(makePeriod(3, new Date("2027-01-05")).months, ["2026-11", "2026-12", "2027-01"]);
});

test("TND integer millimes preserve three decimal digits and signed gross profit", () => {
    assert.equal(toMillimes(0.1), 100);
    assert.equal(addMoney(toMillimes("0.100"), toMillimes("0.200")), 300);
    assert.equal(formatTnd(toMillimes("-1234.567")), "-1,234.567 TND");
    assert.throws(() => toMillimes(0.0001), /Invalid monetary/);
    assert.throws(() => toMillimes(Number.POSITIVE_INFINITY), /safe numeric/);
    assert.throws(() => addMoney(Number.MAX_SAFE_INTEGER, 1), /safe range/);
});

test("operational cohort uses creation dates and current status", () => {
    const actual = calculateOperations(purchases, sales.map(s => s.sale), invoices, period);
    assert.equal(actual.purchaseOrders, 3);
    assert.equal(actual.pendingReceipts, 1);
    assert.equal(actual.receivedOrders, 0);
    assert.equal(actual.salesOrders, 3);
    assert.equal(actual.confirmedSales, 2);
    assert.equal(actual.invoices, 2);
    assert.equal(actual.partiallyPaidInvoices, 1);
    assert.equal(actual.paidInvoices, 1);
    assert.equal(actual.monthly[0].purchaseOrders, 2);
});

test("financial cohort uses invoice issue and purchase/sale confirmation dates", () => {
    const actual = calculateFinance(purchases, sales, invoices, period);
    assert.equal(actual.invoicedHt, 150000);
    assert.equal(actual.invoicedTtc, 178500);
    assert.equal(actual.customerPaid, 129500);
    assert.equal(actual.customerOutstanding, 49000);
    assert.equal(actual.purchaseCommitments, 300125);
    assert.equal(actual.grossProfit, 8000);
    assert.equal(actual.monthly[0].purchaseCommitmentsTtc, 200000);
    assert.equal(actual.monthly[1].purchaseCommitmentsTtc, 100125);
    assert.deepEqual(actual.committedPurchases.map(p => p.id), [1,3]);
});

test("missing costs make gross profit unavailable without corrupting other KPIs", () => {
    const actual = calculateFinance(purchases, [...sales, { sale: sale(5, "CONFIRMED", october, october), grossProfit: null }], invoices, period);
    assert.equal(actual.grossProfit, null);
    assert.equal(actual.grossProfitMissing, 1);
    assert.equal(actual.invoicedTtc, 178500);
});

test("supplier payments sum per purchase, not per selected page", () => {
    const actual = calculateSupplierBalances(
        [{ id: 1, totalMillimes: 100125 }, { id: 3, totalMillimes: 200000 }],
        new Map([[1, [{ id: 55, purchaseOrderId: 1, amount: "30.025" }]], [3, []]]),
    );
    assert.deepEqual(actual, { paid: 30025, outstanding: 270100, purchaseCount: 2 });
    assert.throws(() => calculateSupplierBalances([{ id: 1, totalMillimes: 1000 }], new Map()), /Missing/);
    assert.throws(() => calculateSupplierBalances([{ id: 1, totalMillimes: 1000 }],
        new Map([[1, [{ id: 4, purchaseOrderId: 1, amount: 2 }]]])), /inconsistent/);
});

test("empty documents produce zero KPIs; inconsistent invoice amounts fail", () => {
    const finance = calculateFinance([], [], [], period);
    assert.equal(finance.invoicedTtc, 0);
    assert.equal(finance.grossProfit, 0);
    assert.equal(finance.purchaseCommitments, 0);
    assert.throws(() => calculateFinance([], [], [invoice(5, october, 100, 119, 100, 18, "PARTIALLY_PAID")], period), /inconsistent/);
});

test("paginator reads every page including page beyond first 100 rows", async () => {
    const rows = Array.from({ length: 205 }, (_, i) => ({ id: i + 1 }));
    const calls = [];
    const result = await readAllPages(async (page, size) => {
        calls.push(page);
        return { content: rows.slice(page * size, (page + 1) * size), number: page, totalPages: 3, totalElements: 205, last: page === 2 };
    }, row => row.id, new AbortController().signal);
    assert.deepEqual(calls, [0, 1, 2]);
    assert.equal(result.length, 205);
});

test("paginator rejects limits, duplicated records and changed totals", async () => {
    const signal = new AbortController().signal;
    await assert.rejects(readAllPages(async () => ({ content: [], number: 0, totalPages: 101, totalElements: 10001, last: false }), row => row.id, signal), /limit/);
    await assert.rejects(readAllPages(async page => ({ content: [{ id: 1 }], number: page, totalPages: 2, totalElements: 2, last: page === 1 }), row => row.id, signal), /Duplicate/);
    await assert.rejects(readAllPages(async page => ({ content: [{ id: page+1 }], number: page, totalPages: 2, totalElements: page === 0 ? 2 : 3, last: page === 1 }), row => row.id, signal), /changed/);
});

test("paginator supports empty lists and aborts safely", async () => {
    assert.deepEqual(await readAllPages(async () => ({ content: [], number: 0, totalPages: 0, totalElements: 0, last: true }), row => row.id, new AbortController().signal), []);
    const controller = new AbortController();
    controller.abort();
    await assert.rejects(readAllPages(async () => { throw new Error("Unexpected call"); }, row => row.id, controller.signal), { name: "AbortError" });
});

test("dashboard operational permissions are available to all roles, finance only management", () => {
    for (const role of Object.values(ROLES)) assert.ok(hasPermission(role, P.COMMERCIAL_DASHBOARD_VIEW));
    assert.equal(hasPermission(ROLES.EMPLOYEE, P.FINANCIAL_VIEW), false);
    assert.equal(hasPermission(ROLES.EMPLOYEE, P.PURCHASE_PAYMENT_VIEW), false);
    assert.equal(hasPermission(ROLES.MANAGER, P.FINANCIAL_VIEW), true);
    assert.equal(hasPermission(undefined, P.COMMERCIAL_DASHBOARD_VIEW), false);
});

test("router and navigation include the permission-guarded dashboard; employee branch uses summaries", () => {
    const router = readFileSync(new URL("../../src/app/router.tsx", import.meta.url), "utf8");
    const navigation = readFileSync(new URL("../../src/config/navigation.ts", import.meta.url), "utf8");
    const api = readFileSync(new URL("../../src/features/commercial-dashboard/api/commercialDashboard.api.ts", import.meta.url), "utf8");
    const hook = readFileSync(new URL("../../src/features/commercial-dashboard/hooks/useCommercialDashboard.ts", import.meta.url), "utf8");
    assert.match(router, /permissions=\{\[PERMISSIONS\.COMMERCIAL_DASHBOARD_VIEW\]\}[^]*?path="commercial\/dashboard"/);
    assert.ok(navigation.includes('path: "/commercial/dashboard"'));
    assert.ok(api.includes('"/purchase-orders/summaries"'));
    assert.ok(api.includes('"/sales-orders/management"'));
    assert.ok(hook.includes("enabled: canSupplierPayments && dashboardQuery.isSuccess"));
});
