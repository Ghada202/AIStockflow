import type { ForecastProduct, ForecastScope, StockForecastResponse } from "../../src/features/stock-forecast/forecast.types";
import { summarizeProducts } from "../../src/features/stock-forecast/utils/forecastDomain";

export const warehouses = [
    { id: 1, code: "MAIN", name: "Main warehouse", active: true, defaultWarehouse: true },
    { id: 2, code: "NORTH", name: "North warehouse", active: true, defaultWarehouse: false },
];
export const stockOptions = [
    { warehouseId: 1, productId: 11, productSku: "A11", productName: "Motor", quantity: 30 },
    { warehouseId: 1, productId: 12, productSku: "B12", productName: "Bearing", quantity: 0 },
];

const asOfDate = "2026-12-17";
const day = (offset: number) => new Date(Date.UTC(2026, 11, 17 + offset)).toISOString().slice(0, 10);

export function resultFor(scope: ForecastScope): StockForecastResponse {
    const first: ForecastProduct = {
        productId: 11, productSku: "A11", productName: "Motor", onHand: 30, minimumStock: 10,
        historyDays: 42, nonzeroDays: 42, model: "MOVING_AVERAGE_28",
        expectedDemand: 3 * scope.horizonDays, projectedStock: Math.max(0, 30 - 3 * scope.horizonDays),
        estimatedStockoutDate: scope.horizonDays >= 10 ? day(10) : null,
        suggestedReorder: Math.max(0, 3 * scope.horizonDays + 10 - 30),
        validationMaeDaily: 0, validationMaeWeekly: 0, validationFolds: 4,
        risk: scope.horizonDays >= 10 ? "STOCKOUT_RISK" : "BELOW_MINIMUM",
        history: scope.productId === undefined ? [] : Array.from({ length: 42 }, (_, i) => ({ date: day(i - 42), quantity: 3 })),
        forecast: scope.productId === undefined ? [] : Array.from({ length: scope.horizonDays }, (_, i) => ({ date: day(i + 1), quantity: 3 })),
    };
    const second: ForecastProduct = {
        productId: 12, productSku: "B12", productName: "Bearing", onHand: 0, minimumStock: 5,
        historyDays: 0, nonzeroDays: 0, model: null, expectedDemand: null, projectedStock: null,
        estimatedStockoutDate: asOfDate, suggestedReorder: null, risk: "OUT_OF_STOCK",
        validationMaeDaily: null, validationMaeWeekly: null, validationFolds: 0, history: [], forecast: [],
    };
    const products = [second, first].filter(row => scope.productId === undefined || scope.productId === row.productId);
    const warehouse = warehouses.find(w => w.id === scope.warehouseId)!;
    return {
        warehouseId: scope.warehouseId, warehouseCode: warehouse.code, warehouseName: warehouse.name,
        asOfDate, snapshotAt: asOfDate + "T10:00:00Z", horizonDays: scope.horizonDays,
        modelVersion: products.length ? "7.1.0" : null, seriesIncluded: scope.productId !== undefined,
        summary: summarizeProducts(products), products,
    };
}
