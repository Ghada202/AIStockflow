import type {
    ForecastDayPoint, ForecastHorizon, ForecastModel, ForecastProduct, ForecastRisk, ForecastScope,
    ForecastStockOption, ForecastSummary, ForecastWarehouse, StockForecastResponse,
} from "../forecast.types";

export const FORECAST_HORIZONS = [7, 30, 90] as const;

export const RISK_LABELS: Record<ForecastRisk, string> = {
    OUT_OF_STOCK: "Out of stock",
    STOCKOUT_RISK: "Stockout risk",
    BELOW_MINIMUM: "At / below minimum",
    INSUFFICIENT_HISTORY: "Insufficient history",
    HEALTHY: "Healthy",
};

export const RISK_ORDER: readonly ForecastRisk[] = [
    "OUT_OF_STOCK", "STOCKOUT_RISK", "BELOW_MINIMUM", "INSUFFICIENT_HISTORY", "HEALTHY",
];

export const MODEL_LABELS: Record<ForecastModel, string> = {
    MOVING_AVERAGE_28: "28-day moving average",
    WEEKDAY_RIDGE: "Weekday ridge regression",
};

export function isId(value: unknown): value is number {
    return typeof value === "number" && Number.isSafeInteger(value) && value > 0;
}

export function parseId(value: string | null): number | undefined {
    if (value === null || !/^[1-9]\d*$/.test(value)) return undefined;
    const id = Number(value);
    return isId(id) ? id : undefined;
}

export function isHorizon(value: unknown): value is ForecastHorizon {
    return value === 7 || value === 30 || value === 90;
}

export function preferredWarehouse(warehouses: readonly ForecastWarehouse[]): number | undefined {
    return warehouses.find(row => row.active && row.defaultWarehouse)?.id ??
        warehouses.find(row => row.active)?.id;
}

export function sameScope(a: ForecastScope | null, b: ForecastScope | null): boolean {
    return a !== null && b !== null && a.warehouseId === b.warehouseId &&
        a.horizonDays === b.horizonDays && a.productId === b.productId;
}

export type ScopeResult = { scope: ForecastScope; error: null } | { scope: null; error: string };

/** Absent params use a default; invalid explicit params never trigger inference. */
export function readScope(params: URLSearchParams, warehouses: readonly ForecastWarehouse[]): ScopeResult {
    for (const key of ["warehouseId", "horizonDays", "productId"]) {
        if (params.getAll(key).length > 1) return { scope: null, error: "Duplicate forecast filters." };
    }
    const warehouse = params.has("warehouseId") ? parseId(params.get("warehouseId")) : preferredWarehouse(warehouses);
    if (warehouse === undefined || !warehouses.some(w => w.active && w.id === warehouse)) {
        return { scope: null, error: "Select an active warehouse." };
    }
    const horizon = params.has("horizonDays") ? params.get("horizonDays") : "30";
    if (horizon !== "7" && horizon !== "30" && horizon !== "90") {
        return { scope: null, error: "Select a forecast horizon of 7, 30 or 90 days." };
    }
    const product = params.has("productId") ? parseId(params.get("productId")) : undefined;
    if (params.has("productId") && product === undefined) {
        return { scope: null, error: "Select a valid product." };
    }
    return { scope: { warehouseId: warehouse, horizonDays: Number(horizon) as ForecastHorizon,
        ...(product === undefined ? {} : { productId: product }) }, error: null };
}

export function scopeSearch(scope: ForecastScope): URLSearchParams {
    const params = new URLSearchParams({
        warehouseId: String(scope.warehouseId),
        horizonDays: String(scope.horizonDays),
    });
    if (scope.productId !== undefined) params.set("productId", String(scope.productId));
    return params;
}

export function forecastPath(scope?: ForecastScope): string {
    return scope ? "/stock-forecasts?" + scopeSearch(scope).toString() : "/stock-forecasts";
}

export const emptySummary = (): ForecastSummary => ({
    totalProducts: 0, forecastedProducts: 0, insufficientHistory: 0, outOfStock: 0,
    stockoutRisk: 0, belowMinimum: 0, healthy: 0, reorderCandidates: 0,
});

export function summarizeProducts(rows: readonly ForecastProduct[]): ForecastSummary {
    const result = emptySummary();
    for (const row of rows) {
        result.totalProducts++;
        if (row.model === null) result.insufficientHistory++;
        else result.forecastedProducts++;
        if (row.risk === "OUT_OF_STOCK") result.outOfStock++;
        if (row.risk === "STOCKOUT_RISK") result.stockoutRisk++;
        if (row.risk === "BELOW_MINIMUM") result.belowMinimum++;
        if (row.risk === "HEALTHY") result.healthy++;
        if (row.suggestedReorder !== null && row.suggestedReorder > 0) result.reorderCandidates++;
    }
    return result;
}

export function orderedProducts(rows: readonly ForecastProduct[]): ForecastProduct[] {
    return [...rows].sort((a, b) => RISK_ORDER.indexOf(a.risk) - RISK_ORDER.indexOf(b.risk)
        || a.productName.localeCompare(b.productName) || a.productId - b.productId);
}

export function priorityProducts(rows: readonly ForecastProduct[]): ForecastProduct[] {
    return orderedProducts(rows.filter(row =>
        row.risk === "OUT_OF_STOCK" || row.risk === "STOCKOUT_RISK" || row.risk === "BELOW_MINIMUM"
        || (row.suggestedReorder ?? 0) > 0));
}

export function matchesProduct(row: ForecastProduct, keyword: string): boolean {
    const search = keyword.trim().toLocaleLowerCase();
    return !search || [row.productName, row.productSku, String(row.productId)]
        .some(value => value.toLocaleLowerCase().includes(search));
}

export function formatUnits(value: number | null): string {
    return value === null ? "—" : new Intl.NumberFormat("en", { maximumFractionDigits: 3 }).format(value);
}

export function formatDate(value: string | null): string {
    if (value === null) return "—";
    return new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "UTC" })
        .format(new Date(value + "T00:00:00Z"));
}

export function formatSnapshot(value: string): string {
    return new Intl.DateTimeFormat("en-GB", {
        dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Tunis",
    }).format(new Date(value)) + " (Tunis)";
}

export class InvalidForecastResponse extends Error {
    constructor() {
        super("The server returned an invalid or incomplete forecast response.");
        this.name = "InvalidForecastResponse";
    }
}

function verify(condition: unknown): asserts condition {
    if (!condition) throw new InvalidForecastResponse();
}

function record(value: unknown): Record<string, unknown> {
    verify(value !== null && typeof value === "object" && !Array.isArray(value));
    return value as Record<string, unknown>;
}

function text(value: unknown): string {
    verify(typeof value === "string" && value.trim().length > 0);
    return value;
}

function id(value: unknown): number {
    verify(isId(value));
    return value;
}

function number(value: unknown): number {
    verify(typeof value === "number" && Number.isFinite(value) && value >= 0);
    return value;
}

function count(value: unknown): number {
    const n = number(value);
    verify(Number.isSafeInteger(n));
    return n;
}

function optionalNumber(value: unknown): number | null {
    return value == null ? null : number(value);
}

function optionalCount(value: unknown): number | null {
    return value == null ? null : count(value);
}

function calendarDate(value: unknown): string {
    const s = text(value);
    verify(/^\d{4}-\d{2}-\d{2}$/.test(s));
    const parsed = new Date(s + "T00:00:00Z");
    verify(Number.isFinite(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === s);
    return s;
}

function plusDays(day: string, offset: number): string {
    const d = new Date(day + "T00:00:00Z");
    d.setUTCDate(d.getUTCDate() + offset);
    return d.toISOString().slice(0, 10);
}

function points(value: unknown, firstDate: string, length: number): ForecastDayPoint[] {
    verify(Array.isArray(value) && value.length === length);
    return value.map((entry, index) => {
        const row = record(entry);
        const date = calendarDate(row.date);
        verify(date === plusDays(firstDate, index));
        return { date, quantity: number(row.quantity) };
    });
}

function product(value: unknown, scope: ForecastScope, asOf: string): ForecastProduct {
    const row = record(value);
    const resultId = id(row.productId);
    const historyDays = count(row.historyDays);
    const nonzeroDays = count(row.nonzeroDays);
    const validationFolds = count(row.validationFolds);
    verify(historyDays <= 90 && nonzeroDays <= historyDays && validationFolds <= 6);
    const model = row.model == null ? null : row.model;
    verify(model === null || model === "MOVING_AVERAGE_28" || model === "WEEKDAY_RIDGE");
    const risk = row.risk;
    verify(typeof risk === "string" && (RISK_ORDER as readonly string[]).includes(risk));
    const onHand = count(row.onHand);
    const minimumStock = count(row.minimumStock);
    const expectedDemand = optionalNumber(row.expectedDemand);
    const projectedStock = optionalNumber(row.projectedStock);
    const suggestedReorder = optionalCount(row.suggestedReorder);
    const validationMaeDaily = optionalNumber(row.validationMaeDaily);
    const validationMaeWeekly = optionalNumber(row.validationMaeWeekly);
    const estimatedStockoutDate = row.estimatedStockoutDate == null ? null : calendarDate(row.estimatedStockoutDate);

    verify((historyDays >= 28 && nonzeroDays >= 4) === (model !== null));
    if (model === null) {
        verify(expectedDemand === null && projectedStock === null && suggestedReorder === null &&
            validationMaeDaily === null && validationMaeWeekly === null && validationFolds === 0);
    } else {
        verify(expectedDemand !== null && projectedStock !== null && suggestedReorder !== null &&
            validationMaeDaily !== null && validationMaeWeekly !== null && validationFolds >= 2);
    }
    if (onHand === 0) {
        verify(risk === "OUT_OF_STOCK" && estimatedStockoutDate === asOf);
    } else {
        verify(risk !== "OUT_OF_STOCK");
        if (model === null) {
            verify(estimatedStockoutDate === null &&
                risk === (onHand <= minimumStock ? "BELOW_MINIMUM" : "INSUFFICIENT_HISTORY"));
        } else {
            verify(risk !== "INSUFFICIENT_HISTORY");
        }
        if (estimatedStockoutDate !== null) {
            verify(model !== null && estimatedStockoutDate > asOf &&
                estimatedStockoutDate <= plusDays(asOf, scope.horizonDays));
        }
    }
    if (expectedDemand !== null && projectedStock !== null && suggestedReorder !== null) {
        verify(Math.abs(Math.max(0, onHand - expectedDemand) - projectedStock) <= .002);
        verify(Math.abs(Math.max(0, Math.ceil(expectedDemand + minimumStock - onHand)) - suggestedReorder) <= 1);
    }
    const hasSeries = scope.productId !== undefined;
    if (hasSeries) verify(resultId === scope.productId);
    const history = points(row.history, plusDays(asOf, -historyDays), hasSeries ? historyDays : 0);
    const forecast = points(row.forecast, plusDays(asOf, 1), hasSeries && model !== null ? scope.horizonDays : 0);
    if (hasSeries) {
        verify(history.filter(point => point.quantity > 0).length === nonzeroDays);
        if (expectedDemand !== null) {
            verify(Math.abs(forecast.reduce((sum, point) => sum + point.quantity, 0) - expectedDemand)
                <= scope.horizonDays * .001 + .002);
        }
    }
    // Explicit projection: no private/financial fields from unknown server keys.
    return {
        productId: resultId, productSku: text(row.productSku), productName: text(row.productName),
        onHand, minimumStock, historyDays, nonzeroDays, model, expectedDemand, projectedStock,
        estimatedStockoutDate, suggestedReorder, validationMaeDaily, validationMaeWeekly, validationFolds,
        risk: risk as ForecastRisk, history, forecast,
    };
}

export function decodeForecast(value: unknown, scope: ForecastScope): StockForecastResponse {
    const row = record(value);
    verify(isId(scope.warehouseId) && isHorizon(scope.horizonDays) &&
        (scope.productId === undefined || isId(scope.productId)));
    verify(row.warehouseId === scope.warehouseId && row.horizonDays === scope.horizonDays);
    verify(row.seriesIncluded === (scope.productId !== undefined));
    const asOfDate = calendarDate(row.asOfDate);
    const snapshotAt = text(row.snapshotAt);
    verify(Number.isFinite(Date.parse(snapshotAt)) && /(?:Z|[+-]\d{2}:\d{2})$/.test(snapshotAt));
    verify(Array.isArray(row.products) && row.products.length <= 500);
    if (scope.productId !== undefined) verify(row.products.length === 1);
    const products = row.products.map(entry => product(entry, scope, asOfDate));
    verify(new Set(products.map(item => item.productId)).size === products.length);

    const expectedSummary = summarizeProducts(products);
    const rawSummary = record(row.summary);
    for (const key of Object.keys(expectedSummary) as (keyof ForecastSummary)[]) {
        verify(rawSummary[key] === expectedSummary[key]);
    }
    const modelVersion = row.modelVersion == null ? null : text(row.modelVersion);
    verify(products.length === 0 ? modelVersion === null : modelVersion !== null);
    return {
        warehouseId: scope.warehouseId,
        warehouseCode: text(row.warehouseCode),
        warehouseName: text(row.warehouseName),
        horizonDays: scope.horizonDays,
        asOfDate, snapshotAt, modelVersion,
        seriesIncluded: scope.productId !== undefined,
        summary: expectedSummary,
        products: orderedProducts(products),
    };
}

export function decodeWarehouses(value: unknown): ForecastWarehouse[] {
    verify(Array.isArray(value));
    const rows = value.map(entry => {
        const row = record(entry);
        verify(typeof row.active === "boolean" && typeof row.defaultWarehouse === "boolean");
        return {
            id: id(row.id), name: text(row.name), code: text(row.code),
            active: row.active, defaultWarehouse: row.defaultWarehouse,
        };
    });
    verify(new Set(rows.map(row => row.id)).size === rows.length);
    return rows.filter(row => row.active).sort((a, b) =>
        Number(b.defaultWarehouse) - Number(a.defaultWarehouse) || a.name.localeCompare(b.name));
}

export function decodeStockOptions(value: unknown, warehouseId: number): ForecastStockOption[] {
    verify(Array.isArray(value));
    const rows = value.map(entry => {
        const row = record(entry);
        verify(row.warehouseId === warehouseId);
        return {
            productId: id(row.productId), productSku: text(row.productSku),
            productName: text(row.productName), quantity: count(row.quantity),
        };
    });
    verify(new Set(rows.map(row => row.productId)).size === rows.length);
    return rows.sort((a, b) => a.productName.localeCompare(b.productName) || a.productId - b.productId);
}
