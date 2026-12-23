import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

const auth = vi.hoisted(() => ({
    role: "ROLE_EMPLOYEE" as "ROLE_EMPLOYEE" | "ROLE_ADMIN" | "ROLE_MANAGER",
    authenticated: true,
}));
const get = vi.hoisted(() => vi.fn());

vi.mock("../../src/context/Auth", async () => {
    const { hasPermission } = await import("../../src/config/permissions");
    return { useAuth: () => ({
        user: auth.authenticated ? { id: 42, role: auth.role, active: true } : null,
        loading: false, isAuthenticated: auth.authenticated,
        can: (permission: import("../../src/config/permissions").Permission) =>
            auth.authenticated && hasPermission(auth.role, permission),
    }) };
});
vi.mock("../../src/api/client", () => ({ api: { get } }));

import StockForecastPage from "../../src/features/stock-forecast/pages/StockForecastPage";
import DashboardWithForecast from "../../src/features/stock-forecast/components/DashboardWithForecast";
import { PERMISSIONS as P } from "../../src/config/permissions";
import RoleGuard from "../../src/guards/RoleGuard";
import ProtectedRoute from "../../src/guards/ProtectedRoute";
import type { ForecastScope } from "../../src/features/stock-forecast/forecast.types";
import { resultFor, warehouses, stockOptions } from "../fixtures/stockForecastFixtures";

function mount(path: string) {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
    return render(
        <QueryClientProvider client={client}>
            <MemoryRouter initialEntries={[path]}>
                <Routes>
                    <Route path="/login" element={<h1>Login screen</h1>} />
                    <Route path="/403" element={<h1>Forbidden</h1>} />
                    <Route element={<ProtectedRoute />}>
                        <Route element={<RoleGuard permissions={[P.STOCK_FORECAST_VIEW]} />}>
                            <Route path="/stock-forecasts" element={<StockForecastPage />} />
                            <Route path="/dashboard" element={<DashboardWithForecast><h1>Existing dashboard</h1></DashboardWithForecast>} />
                        </Route>
                    </Route>
                </Routes>
            </MemoryRouter>
        </QueryClientProvider>,
    );
}

beforeEach(() => {
    auth.role = "ROLE_EMPLOYEE"; auth.authenticated = true; get.mockReset();
    get.mockImplementation(async (path: string, config: { params?: ForecastScope }) => {
        if (path === "/warehouses/active/summary") return { data: warehouses };
        if (path === "/warehouse-stocks/warehouse/1/summary") return { data: stockOptions };
        if (path === "/warehouse-stocks/warehouse/2/summary") return { data: stockOptions.map(s => ({...s, warehouseId:2})) };
        if (path === "/ai/stock-forecast" && config.params) return { data: resultFor(config.params) };
        throw new Error("Unexpected API path " + path);
    });
});

describe("StockFlow V7 page and dashboard integration", () => {
    it("redirects a guest without issuing any forecast or lookup request", async () => {
        auth.authenticated = false;
        mount("/stock-forecasts");
        expect(await screen.findByRole("heading", {name:"Login screen"})).toBeInTheDocument();
        expect(get).not.toHaveBeenCalled();
    });
    it("loads the default warehouse and distinguishes zero from unavailable demand", async () => {
        mount("/stock-forecasts");
        const row = await screen.findByRole("row", { name: /Bearing/ });
        expect(within(row).getByText("Out of stock")).toBeInTheDocument();
        expect(within(row).getAllByText("—").length).toBeGreaterThan(0);
        expect(get.mock.calls.every(([path]) => !String(path).includes("management"))).toBe(true);
    });
    it("navigates to product details, displaying history and forecast values", async () => {
        mount("/stock-forecasts");
        fireEvent.click(await screen.findByRole("link", {name:"View forecast for Motor"}));
        expect(await screen.findByRole("heading", {name:"Daily demand"})).toBeInTheDocument();
        expect(screen.getByText("View daily values (72 days)")).toBeInTheDocument();
        expect(get.mock.calls.some(([path, options]) => path === "/ai/stock-forecast" && options.params.productId === 11)).toBe(true);
    });
    it("does not calculate for malformed URL filters", async () => {
        mount("/stock-forecasts?warehouseId=1&horizonDays=14");
        expect(await screen.findByText(/Select a forecast horizon/)).toBeInTheDocument();
        expect(get.mock.calls.some(([path]) => path === "/ai/stock-forecast")).toBe(false);
    });
    it("commits new horizon only when Run forecast is clicked", async () => {
        mount("/stock-forecasts");
        await screen.findByRole("heading", {name:"Product forecasts"});
        fireEvent.change(screen.getByLabelText("Horizon"), { target: { value: "7" } });
        expect(get.mock.calls.filter(([path]) => path === "/ai/stock-forecast")).toHaveLength(1);
        fireEvent.click(screen.getByRole("button", {name:"Run forecast"}));
        await waitFor(() => expect(get.mock.calls.some(([path, options]) =>
            path === "/ai/stock-forecast" && options.params.horizonDays === 7)).toBe(true));
    });
    it.each(["ROLE_ADMIN", "ROLE_MANAGER", "ROLE_EMPLOYEE"] as const)(
        "keeps original %s dashboard while adding operational stock KPIs", async (role) => {
            auth.role = role;
            mount("/dashboard");
            expect(screen.getByRole("heading", {name:"Existing dashboard"})).toBeInTheDocument();
            expect(await screen.findByRole("heading", {name:"Priority stock alerts"})).toBeInTheDocument();
            expect(get.mock.calls.map(([path]) => path)).toEqual(["/warehouses/active/summary", "/ai/stock-forecast"]);
        },
    );
    it("can recover from the warehouse product cap by selecting one product", async () => {
        get.mockImplementation(async (path: string, config: { params?: ForecastScope }) => {
            if (path === "/warehouses/active/summary") return { data: warehouses };
            if (path === "/warehouse-stocks/warehouse/1/summary") return { data: stockOptions };
            if (path === "/ai/stock-forecast" && config.params?.productId === 11) return { data: resultFor(config.params) };
            throw { isAxiosError: true, response: { status: 422 } };
        });
        mount("/stock-forecasts");
        await screen.findByText("Forecast unavailable");
        await waitFor(() => expect(screen.getByRole("option", { name: /Motor/ })).toBeInTheDocument());
        fireEvent.change(screen.getByLabelText("Product"), { target: { value: "11" } });
        fireEvent.click(screen.getByRole("button", { name: "Run forecast" }));
        expect(await screen.findByRole("heading", { name: "Daily demand" })).toBeInTheDocument();
    });
    it("AI failure does not remove the existing dashboard", async () => {
        get.mockImplementation(async (path: string) => {
            if (path === "/warehouses/active/summary") return { data: warehouses };
            throw new Error("AI unavailable");
        });
        mount("/dashboard");
        expect(await screen.findByText("Forecast unavailable")).toBeInTheDocument();
        expect(screen.getByRole("heading", {name:"Existing dashboard"})).toBeInTheDocument();
    });
});
