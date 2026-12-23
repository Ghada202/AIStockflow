import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { canRetryQuery, queryRetryDelay, mapInBatches } from "../../src/lib/requestPolicy.ts";
import {
    isValidSessionUser, sameIdentity, isCurrentSession, shouldRecheckSession,
} from "../../src/lib/sessionPolicy.ts";
import { filterNavigationGroups } from "../../src/config/navigationSearch.ts";
import { hasPermission, PERMISSIONS } from "../../src/config/permissions.ts";

test("retry policy never retries client errors or cancelled requests", () => {
    for (const status of [400, 401, 403, 404, 409, 422, 429]) {
        assert.equal(canRetryQuery(0, status), false);
    }
    assert.equal(canRetryQuery(0, undefined, "AbortError"), false);
    assert.equal(canRetryQuery(0, undefined, "CanceledError"), false);
});

test("server and network errors receive at most two retries", () => {
    for (const status of [undefined, 500, 503]) {
        assert.equal(canRetryQuery(0, status), true);
        assert.equal(canRetryQuery(1, status), true);
        assert.equal(canRetryQuery(2, status), false);
    }
    assert.deepEqual([0, 1, 2, 3, 10].map(queryRetryDelay), [1000, 2000, 4000, 5000, 5000]);
});

test("warehouse batching limits simultaneous reads and retains order", async () => {
    let active = 0;
    let peak = 0;
    const ids = Array.from({ length: 23 }, (_, index) => index + 1);
    const signal = new AbortController().signal;
    const rows = await mapInBatches(ids, 5, signal, async (id, passedSignal) => {
        assert.equal(passedSignal, signal);
        active += 1;
        peak = Math.max(peak, active);
        await new Promise(resolve => setTimeout(resolve, (id % 5) + 1));
        active -= 1;
        return id * 2;
    });
    assert.equal(peak, 5);
    assert.deepEqual(rows, ids.map(id => id * 2));
});

test("failed warehouse batch rejects only after all in-flight reads settle", async () => {
    const seen = [];
    const finished = [];
    const signal = new AbortController().signal;
    await assert.rejects(mapInBatches([1, 2, 3, 4], 2, signal, async id => {
        seen.push(id);
        if (id === 1) throw new Error("stock API failed");
        await new Promise(resolve => setTimeout(resolve, 5));
        finished.push(id);
        return id;
    }), /stock API failed/);
    assert.deepEqual(seen, [1, 2]);
    assert.deepEqual(finished, [2]);
});

test("aborted stock lookup never starts later batches or returns partial data", async () => {
    const controller = new AbortController();
    const seen = [];
    await assert.rejects(mapInBatches([1, 2, 3], 1, controller.signal, async id => {
        seen.push(id);
        controller.abort();
        return id;
    }), { name: "AbortError" });
    assert.deepEqual(seen, [1]);
});

test("empty and invalid batch inputs are handled", async () => {
    const signal = new AbortController().signal;
    assert.deepEqual(await mapInBatches([], 5, signal, async () => assert.fail("unexpected request")), []);
    for (const concurrency of [0, -1, 0.5, Infinity]) {
        await assert.rejects(mapInBatches([1], concurrency, signal, async id => id), /Concurrency/);
    }
    const aborted = new AbortController();
    aborted.abort();
    await assert.rejects(mapInBatches([], 1, aborted.signal, async id => id), { name: "AbortError" });
});

const user = { id: 1, role: "ROLE_MANAGER", active: true };

test("only valid active V6 user identities are accepted", () => {
    for (const role of ["ROLE_ADMIN", "ROLE_MANAGER", "ROLE_EMPLOYEE"]) {
        assert.equal(isValidSessionUser({ ...user, role }), true);
    }
    for (const invalid of [
        null, undefined, { ...user, active: false }, { ...user, active: "true" },
        { ...user, role: "ROLE_UNKNOWN" }, { ...user, id: 0 },
        { ...user, id: -1 }, { ...user, id: 0.5 },
    ]) assert.equal(isValidSessionUser(invalid), false);
});

test("session identity changes when user ID or role changes", () => {
    assert.equal(sameIdentity(user, { ...user, fullName: "New name" }), true);
    assert.equal(sameIdentity(user, { ...user, id: 2 }), false);
    assert.equal(sameIdentity(user, { ...user, role: "ROLE_EMPLOYEE" }), false);
});

test("responses from a previous token or session version are rejected", () => {
    assert.equal(isCurrentSession(3, 3, "t1", "t1"), true);
    assert.equal(isCurrentSession(3, 4, "t1", "t1"), false);
    assert.equal(isCurrentSession(3, 3, "t1", "t2"), false);
    assert.equal(isCurrentSession(3, 3, "t1", null), false);
});

test("background session check is throttled to one minute and requires visibility", () => {
    assert.equal(shouldRecheckSession(1000, 60999, true), false);
    assert.equal(shouldRecheckSession(1000, 61000, true), true);
    assert.equal(shouldRecheckSession(1000, 61000, false), false);
});

const groups = [{
    id: "commercial", label: "Commercial",
    items: [
        { id: "receipts", label: "Réceptions", path: "/purchase-receipts", permission: PERMISSIONS.PURCHASE_RECEIPT_VIEW },
        { id: "sales", label: "Sales orders", path: "/sales-orders", permission: PERMISSIONS.SALES_ORDER_VIEW },
    ],
}];

test("navigation search supports accents, case, labels, paths and words", () => {
    for (const query of ["RECEPTIONS", "purchase receipts", "commercial Réceptions"]) {
        const filtered = filterNavigationGroups(groups, query);
        assert.deepEqual(filtered[0].items.map(item => item.id), ["receipts"]);
    }
    assert.deepEqual(filterNavigationGroups(groups, "no such page"), []);
    assert.deepEqual(filterNavigationGroups(groups, " "), groups);
    assert.equal(groups[0].items.length, 2);
});

test("navigation search cannot introduce an unauthorized item", () => {
    assert.equal(hasPermission("ROLE_EMPLOYEE", PERMISSIONS.PURCHASE_PAYMENT_VIEW), false);
    assert.deepEqual(filterNavigationGroups(groups, "supplier payments"), []);
    assert.deepEqual(filterNavigationGroups([], "dashboard"), []);
});

test("commercial pages and reports are deferred, login remains eager", () => {
    const router = readFileSync(new URL("../../src/app/router.tsx", import.meta.url), "utf8");
    const commercial = readFileSync(new URL("../../src/app/commercialRoutes.tsx", import.meta.url), "utf8");
    assert.match(router, /import Login from/);
    assert.match(router, /const CommercialReportsPage = lazy\(/);
    assert.match(router, /const CommercialDashboardPage = lazy\(/);
    for (const page of ["CustomersPage", "PurchaseOrdersPage", "PurchaseReceiptsPage",
        "SalesOrdersPage", "InvoicesPage", "PaymentsPage", "CompanySettingsPage"]) {
        assert.ok(commercial.includes(`const ${page} = lazy(`), page);
    }
});

test("employee header cannot mount management notifications", () => {
    const header = readFileSync(new URL("../../src/layouts/Header.tsx", import.meta.url), "utf8");
    assert.equal(hasPermission("ROLE_EMPLOYEE", PERMISSIONS.NOTIFICATION_VIEW), false);
    assert.match(header, /can\(PERMISSIONS\.NOTIFICATION_VIEW\) && <NotificationBell/);
});

test("business writes are not automatically retried or queued offline", () => {
    const source = readFileSync(new URL("../../src/app/queryClient.ts", import.meta.url), "utf8");
    assert.match(source, /mutations:\s*\{[^]*?retry:\s*false/);
    assert.match(source, /networkMode:\s*"always"/);
});
