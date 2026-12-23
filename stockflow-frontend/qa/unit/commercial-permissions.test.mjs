// Node >=22: node --experimental-strip-types --test tests/commercial-permissions.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
    ROLES, PERMISSIONS as P, hasPermission, getDashboardPath,
} from "../../src/config/permissions.ts";

const allRoles = Object.values(ROLES);
const operational = [
    P.CUSTOMER_SUMMARY_VIEW,
    P.PURCHASE_ORDER_VIEW,
    P.PURCHASE_RECEIPT_VIEW,
    P.PURCHASE_RECEIPT_CREATE,
    P.SALES_ORDER_VIEW,
    P.SALES_ORDER_CREATE,
    P.INVOICE_VIEW,
    P.INVOICE_PDF,
    P.INVOICE_PAYMENT_VIEW,
    P.INVOICE_PAYMENT_CREATE,
];
const management = [
    P.CUSTOMER_MANAGE,
    P.PURCHASE_ORDER_MANAGE,
    P.SALES_ORDER_MANAGE,
    P.PURCHASE_PAYMENT_VIEW,
    P.PURCHASE_PAYMENT_CREATE,
    P.COMPANY_SETTINGS_VIEW,
];

test("all three roles have authorized operational commercial permissions", () => {
    for (const role of allRoles) {
        for (const permission of operational) {
            assert.equal(hasPermission(role, permission), true, role + " " + permission);
        }
    }
});

test("management-only commercial permissions are denied to employees", () => {
    for (const permission of management) {
        assert.equal(hasPermission(ROLES.ADMIN, permission), true);
        assert.equal(hasPermission(ROLES.MANAGER, permission), true);
        assert.equal(hasPermission(ROLES.EMPLOYEE, permission), false);
    }
});

test("only administrators can update company settings", () => {
    assert.equal(hasPermission(ROLES.ADMIN, P.COMPANY_SETTINGS_UPDATE), true);
    assert.equal(hasPermission(ROLES.MANAGER, P.COMPANY_SETTINGS_UPDATE), false);
    assert.equal(hasPermission(ROLES.EMPLOYEE, P.COMPANY_SETTINGS_UPDATE), false);
});

test("unauthenticated and unknown roles grant no commercial permissions", () => {
    for (const role of [null, undefined, "ROLE_UNKNOWN"]) {
        for (const permission of [...operational, ...management, P.COMPANY_SETTINGS_UPDATE]) {
            assert.equal(hasPermission(role, permission), false);
        }
    }
});

test("V5 dashboard paths and existing sensitive permissions remain valid", () => {
    assert.equal(getDashboardPath(ROLES.ADMIN), "/admin/dashboard");
    assert.equal(getDashboardPath(ROLES.MANAGER), "/manager/dashboard");
    assert.equal(getDashboardPath(ROLES.EMPLOYEE), "/employee/dashboard");
    assert.equal(hasPermission(ROLES.EMPLOYEE, P.FINANCIAL_VIEW), false);
    assert.equal(hasPermission(ROLES.EMPLOYEE, P.USER_MANAGE), false);
    assert.equal(hasPermission(ROLES.ADMIN, P.USER_MANAGE), true);
});

test("commercial routes are registered and supplier-payment route is separately guarded", () => {
    const router = readFileSync(new URL("../../src/app/router.tsx", import.meta.url), "utf8");
    for (const path of [
        "customers", "purchase-orders", "purchase-orders/:id",
        "purchase-receipts", "purchase-receipts/:id",
        "sales-orders", "sales-orders/:id",
        "invoices", "invoices/:id",
        "payments", "payments/invoices/:id", "payments/purchases/:id",
        "settings/company",
    ]) {
        assert.ok(router.includes(`path="${path}"`), path);
    }

    assert.match(router, /PERMISSIONS\.PURCHASE_PAYMENT_VIEW[^]*?path="payments\/purchases"/);
});
