import { api } from "../../../api/client";
import type { ForecastScope } from "../forecast.types";
import { decodeForecast, decodeStockOptions, decodeWarehouses, isHorizon, isId } from "../utils/forecastDomain";

export async function fetchForecastWarehouses(signal: AbortSignal) {
    const { data } = await api.get<unknown>("/warehouses/active/summary", { signal });
    return decodeWarehouses(data);
}

export async function fetchForecastStockOptions(warehouseId: number, signal: AbortSignal) {
    if (!isId(warehouseId)) throw new Error("Invalid warehouse.");
    const { data } = await api.get<unknown>(`/warehouse-stocks/warehouse/${warehouseId}/summary`, { signal });
    return decodeStockOptions(data, warehouseId);
}

export async function fetchStockForecast(scope: ForecastScope, signal: AbortSignal) {
    if (!isId(scope.warehouseId) || !isHorizon(scope.horizonDays) ||
        (scope.productId !== undefined && !isId(scope.productId))) {
        throw new Error("Invalid forecast filters.");
    }
    const params = {
        warehouseId: scope.warehouseId,
        horizonDays: scope.horizonDays,
        ...(scope.productId === undefined ? {} : { productId: scope.productId }),
    };
    // Existing authenticated Axios; the base URL already ends in /api.
    // Backend may spend 15 s loading data plus two 15 s inference batches.
    const { data } = await api.get<unknown>("/ai/stock-forecast", { params, signal, timeout: 60_000 });
    return decodeForecast(data, scope);
}
