import { describe, it, expect, vi, beforeEach } from "vitest";

const get = vi.hoisted(() => vi.fn());
vi.mock("../../src/api/client", () => ({ api: { get } }));

import { fetchForecastWarehouses, fetchForecastStockOptions, fetchStockForecast } from "../../src/features/stock-forecast/api/stockForecast.api";
import { resultFor, warehouses, stockOptions } from "../fixtures/stockForecastFixtures";

beforeEach(() => get.mockReset());

describe("StockFlow V7 API transport", () => {
    it("uses the Spring endpoint (not FastAPI) with a 60-second budget and cancellation", async () => {
        const scope = { warehouseId: 1, horizonDays: 30 as const };
        const signal = new AbortController().signal;
        get.mockResolvedValueOnce({ data: resultFor(scope) });
        expect((await fetchStockForecast(scope, signal)).summary.totalProducts).toBe(2);
        expect(get).toHaveBeenCalledWith("/ai/stock-forecast", { params: scope, signal, timeout: 60_000 });
    });
    it("requests detailed series only for the selected product", async () => {
        const scope = { warehouseId: 1, horizonDays: 7 as const, productId: 11 };
        const signal = new AbortController().signal;
        get.mockResolvedValueOnce({ data: resultFor(scope) });
        expect((await fetchStockForecast(scope, signal)).products[0]?.forecast).toHaveLength(7);
        expect(get).toHaveBeenCalledWith("/ai/stock-forecast", { params: scope, signal, timeout: 60_000 });
    });
    it("rejects invalid scope without sending a request", async () => {
        await expect(fetchStockForecast({ warehouseId: 0, horizonDays: 30 }, new AbortController().signal))
            .rejects.toThrow();
        expect(get).not.toHaveBeenCalled();
    });
    it("uses only the employee-safe lookup endpoints for selection", async () => {
        const signal = new AbortController().signal;
        get.mockResolvedValueOnce({ data: warehouses }).mockResolvedValueOnce({ data: stockOptions });
        expect(await fetchForecastWarehouses(signal)).toHaveLength(2);
        expect(await fetchForecastStockOptions(1, signal)).toHaveLength(2);
        expect(get.mock.calls.map(call => call[0])).toEqual(["/warehouses/active/summary", "/warehouse-stocks/warehouse/1/summary"]);
    });
    it("rejects malformed responses", async () => {
        get.mockResolvedValueOnce({ data: { products: [] } });
        await expect(fetchStockForecast({ warehouseId: 1, horizonDays: 30 }, new AbortController().signal))
            .rejects.toThrow();
    });
});
