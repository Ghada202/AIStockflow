// Exact public camelCase contract from Spring Boot V7 Step 7.2.
export type ForecastHorizon = 7 | 30 | 90;
export type ForecastRisk =
    | "OUT_OF_STOCK"
    | "STOCKOUT_RISK"
    | "BELOW_MINIMUM"
    | "INSUFFICIENT_HISTORY"
    | "HEALTHY";
export type ForecastModel = "MOVING_AVERAGE_28" | "WEEKDAY_RIDGE";

export interface ForecastDayPoint {
    date: string;
    quantity: number;
}

export interface ForecastScope {
    warehouseId: number;
    horizonDays: ForecastHorizon;
    productId?: number;
}

export interface ForecastWarehouse {
    id: number;
    code: string;
    name: string;
    active: boolean;
    defaultWarehouse: boolean;
}

export interface ForecastStockOption {
    productId: number;
    productSku: string;
    productName: string;
    quantity: number;
}

export interface ForecastProduct {
    productId: number;
    productSku: string;
    productName: string;
    onHand: number;
    minimumStock: number;
    historyDays: number;
    nonzeroDays: number;
    model: ForecastModel | null;
    expectedDemand: number | null;
    projectedStock: number | null;
    estimatedStockoutDate: string | null;
    suggestedReorder: number | null;
    validationMaeDaily: number | null;
    validationMaeWeekly: number | null;
    validationFolds: number;
    risk: ForecastRisk;
    history: ForecastDayPoint[];
    forecast: ForecastDayPoint[];
}

export interface ForecastSummary {
    totalProducts: number;
    forecastedProducts: number;
    insufficientHistory: number;
    outOfStock: number;
    stockoutRisk: number;
    belowMinimum: number;
    healthy: number;
    reorderCandidates: number;
}

export interface StockForecastResponse {
    warehouseId: number;
    warehouseCode: string;
    warehouseName: string;
    asOfDate: string;
    snapshotAt: string;
    horizonDays: ForecastHorizon;
    modelVersion: string | null;
    seriesIncluded: boolean;
    summary: ForecastSummary;
    products: ForecastProduct[];
}
