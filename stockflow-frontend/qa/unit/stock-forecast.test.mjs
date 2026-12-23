// Node >= 22.15: node --experimental-strip-types --test qa/unit/stock-forecast.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
    decodeForecast, decodeWarehouses, decodeStockOptions, emptySummary, formatUnits,
    formatDate, readScope, scopeSearch, forecastPath, sameScope, summarizeProducts,
    priorityProducts, matchesProduct, preferredWarehouse, InvalidForecastResponse,
} from "../../src/features/stock-forecast/utils/forecastDomain.ts";
import { ROLES, PERMISSIONS as P, hasPermission } from "../../src/config/permissions.ts";

const scope = { warehouseId: 1, horizonDays: 30 };
const warehouses = [
    { id: 2, name: "Other", code: "O", active: true, defaultWarehouse: false },
    { id: 1, name: "Main", code: "M", active: true, defaultWarehouse: true },
];
function sample() {
    const unavailable = {
        productId: 12, productSku: "B12", productName: "Bearing", onHand: 0, minimumStock: 5,
        historyDays: 0, nonzeroDays: 0, model: null, expectedDemand: null, projectedStock: null,
        estimatedStockoutDate: "2026-12-17", suggestedReorder: null, validationMaeDaily: null,
        validationMaeWeekly: null, validationFolds: 0, risk: "OUT_OF_STOCK", history: [], forecast: [],
    };
    const predicted = {
        ...unavailable, productId: 11, productSku: "A11", productName: "Motor", onHand: 30, minimumStock: 10,
        historyDays: 42, nonzeroDays: 42, model: "MOVING_AVERAGE_28", expectedDemand: 90, projectedStock: 0,
        estimatedStockoutDate: "2026-12-27", suggestedReorder: 70, validationMaeDaily: 0,
        validationMaeWeekly: 0, validationFolds: 4, risk: "STOCKOUT_RISK",
    };
    return {
        warehouseId: 1, warehouseCode: "M", warehouseName: "Main", asOfDate: "2026-12-17",
        snapshotAt: "2026-12-17T10:00:00Z", horizonDays: 30, modelVersion: "7.1.0",
        seriesIncluded: false, products: [predicted, unavailable],
        summary: {
            totalProducts: 2, forecastedProducts: 1, insufficientHistory: 1, outOfStock: 1,
            stockoutRisk: 1, belowMinimum: 0, healthy: 0, reorderCandidates: 1,
        },
    };
}

test("all operational roles have forecast access without changing finance rights", () => {
    for (const role of Object.values(ROLES)) assert.equal(hasPermission(role, P.STOCK_FORECAST_VIEW), true);
    assert.equal(hasPermission(ROLES.EMPLOYEE, P.FINANCIAL_VIEW), false);
    assert.equal(hasPermission(ROLES.EMPLOYEE, P.PURCHASE_PAYMENT_VIEW), false);
    assert.equal(hasPermission(undefined, P.STOCK_FORECAST_VIEW), false);
    assert.equal(hasPermission("UNKNOWN", P.STOCK_FORECAST_VIEW), false);
});
test("route is guarded and all three dashboard pages are preserved inside wrapper", () => {
    const router = readFileSync(new URL("../../src/app/router.tsx", import.meta.url), "utf8");
    assert.match(router, /PERMISSIONS\.STOCK_FORECAST_VIEW[^]*?path="stock-forecasts"/);
    for (const name of ["Admin", "Manager", "Employee"]) {
        assert.ok(router.includes(`<DashboardWithForecast><${name}Dashboard /></DashboardWithForecast>`));
    }
    const nav = readFileSync(new URL("../../src/config/navigation.ts", import.meta.url), "utf8");
    assert.match(nav, /path: "\/stock-forecasts"[^]*?PERMISSIONS\.STOCK_FORECAST_VIEW/);
});
test("default warehouse is chosen from active options only", () => {
    assert.equal(preferredWarehouse(warehouses), 1);
    assert.equal(preferredWarehouse([{ ...warehouses[1], active: false }, warehouses[0]]), 2);
    assert.equal(preferredWarehouse([]), undefined);
});
test("route filters default and deep links are reversible", () => {
    assert.deepEqual(readScope(new URLSearchParams(), warehouses), { scope, error: null });
    const detail = { ...scope, productId: 11, horizonDays: 90 };
    const params = scopeSearch(detail);
    assert.deepEqual(readScope(params, warehouses), { scope: detail, error: null });
    assert.equal(forecastPath(detail), "/stock-forecasts?warehouseId=1&horizonDays=90&productId=11");
    assert.ok(sameScope(detail, { ...detail }));
    assert.ok(!sameScope(scope, detail));
});
for (const invalid of [
    "warehouseId=999", "warehouseId=0", "warehouseId=1.1", "warehouseId=9007199254740992",
    "warehouseId=1&warehouseId=2", "horizonDays=14", "horizonDays=030", "productId=-1", "productId=",
]) test("invalid explicit URL cannot run analysis: " + invalid, () =>
    assert.equal(readScope(new URLSearchParams(invalid), warehouses).scope, null));

test("valid response, urgent order, correct summary and no invented null values", () => {
    const result = decodeForecast(sample(), scope);
    assert.equal(result.products[0].risk, "OUT_OF_STOCK");
    assert.equal(result.products[0].expectedDemand, null);
    assert.equal(formatUnits(null), "—");
    assert.equal(formatUnits(0), "0");
    assert.equal(result.summary.insufficientHistory, 1);
    assert.equal(result.summary.outOfStock, 1);
    assert.equal(priorityProducts(result.products).length, 2);
    assert.ok(matchesProduct(result.products[1], "a11"));
    assert.equal(formatDate("2026-12-17"), "17 Dec 2026");
});
test("empty warehouse is a valid result, not a prediction", () => {
    const raw = sample();
    raw.products = []; raw.summary = emptySummary(); raw.modelVersion = null;
    assert.deepEqual(decodeForecast(raw, scope).summary, emptySummary());
});
test("unrecognized financial keys are never retained", () => {
    const raw = sample();
    raw.totalProfit = 1000; raw.products[0].unitCost = 99;
    const result = decodeForecast(raw, scope);
    assert.equal("totalProfit" in result, false);
    assert.equal("unitCost" in result.products[1], false);
});
for (const [name, mutate] of [
    ["wrong warehouse", r => r.warehouseId = 2],
    ["wrong horizon", r => r.horizonDays = 7],
    ["duplicate product", r => r.products[1] = r.products[0]],
    ["wrong summary", r => r.summary.totalProducts = 3],
    ["negative stock", r => r.products[0].onHand = -1],
    ["numeric string", r => r.products[0].expectedDemand = "90"],
    ["false zero prediction", r => r.products[1].expectedDemand = 0],
    ["invalid risk", r => r.products[0].risk = "UNKNOWN"],
    ["invalid calendar date", r => r.asOfDate = "2026-02-30"],
    ["series leaked into overview", r => r.products[0].history = [{ date: "2026-12-16", quantity: 3 }]],
    ["model without version", r => r.modelVersion = null],
    ["missing stockout flag", r => r.products[1].risk = "HEALTHY"],
    ["fake history eligibility", r => r.products[0].historyDays = 2],
]) test("reject invalid response: " + name, () => {
    const raw = sample(); mutate(raw); assert.throws(() => decodeForecast(raw, scope), InvalidForecastResponse);
});
test("valid single-product series starts tomorrow; missing/mismatched days fail", () => {
    const raw = sample();
    raw.seriesIncluded = true; raw.products = [raw.products[0]];
    const date = offset => new Date(Date.UTC(2026, 11, 17 + offset)).toISOString().slice(0, 10);
    raw.products[0].history = Array.from({length:42}, (_,i) => ({ date:date(i-42), quantity:3 }));
    raw.products[0].forecast = Array.from({length:30}, (_,i) => ({ date:date(i+1), quantity:3 }));
    raw.summary = summarizeProducts(raw.products);
    const detail = { ...scope, productId: 11 };
    assert.equal(decodeForecast(raw, detail).products[0].forecast.length, 30);
    assert.throws(() => decodeForecast(raw, { ...detail, productId: 12 }), InvalidForecastResponse);
    raw.products[0].forecast[0].date = date(0);
    assert.throws(() => decodeForecast(raw, detail), InvalidForecastResponse);
});
test("lookup results are active, role-safe and warehouse-scoped", () => {
    assert.equal(decodeWarehouses([...warehouses, { id:3, name:"Closed",code:"C",active:false,defaultWarehouse:false }])[0].id,1);
    const stock = [{ warehouseId:1, productId:11, productSku:"A", productName:"Motor", quantity:0, purchasePrice:100 }];
    assert.deepEqual(decodeStockOptions(stock, 1), [{ productId:11, productSku:"A",productName:"Motor",quantity:0 }]);
    assert.throws(() => decodeStockOptions(stock, 2), InvalidForecastResponse);
});
