import { useQuery } from "@tanstack/react-query";
import { useAuth } from "../../../context/Auth";
import { PERMISSIONS, ROLES } from "../../../config/permissions";
import { fetchForecastStockOptions, fetchForecastWarehouses, fetchStockForecast } from "../api/stockForecast.api";
import type { ForecastScope } from "../forecast.types";
import { isHorizon, isId } from "../utils/forecastDomain";

export function useForecastAccess() {
    const { user, isAuthenticated, can } = useAuth();
    const allowedRole = user?.role === ROLES.ADMIN || user?.role === ROLES.MANAGER || user?.role === ROLES.EMPLOYEE;
    return {
        canAccess: Boolean(isAuthenticated && user?.active && allowedRole &&
            can(PERMISSIONS.STOCK_FORECAST_VIEW) && can(PERMISSIONS.WAREHOUSE_VIEW) && can(PERMISSIONS.STOCK_VIEW)),
        identity: [user?.id ?? 0, user?.role ?? "guest"] as const,
    };
}

const policy = {
    staleTime: 120_000,
    gcTime: 300_000,
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    refetchOnMount: true,
} as const;

export function useForecastWarehouses() {
    const { canAccess, identity } = useForecastAccess();
    return useQuery({
        ...policy,
        queryKey: ["stock-forecast", "warehouses", ...identity],
        queryFn: ({ signal }) => {
            if (!canAccess) throw new Error("Forecast access denied.");
            return fetchForecastWarehouses(signal);
        },
        enabled: canAccess,
    });
}

export function useForecastStockOptions(warehouseId: number | undefined, enabled: boolean) {
    const { canAccess, identity } = useForecastAccess();
    return useQuery({
        ...policy,
        queryKey: ["stock-forecast", "stock-options", ...identity, warehouseId ?? null],
        queryFn: ({ signal }) => {
            if (!canAccess || !enabled || !isId(warehouseId)) throw new Error("Stock lookup unavailable.");
            return fetchForecastStockOptions(warehouseId, signal);
        },
        enabled: canAccess && enabled && isId(warehouseId),
    });
}

export function useStockForecast(scope: ForecastScope | null, enabled = true) {
    const { canAccess, identity } = useForecastAccess();
    const authorized = Boolean(canAccess && enabled && scope && isId(scope.warehouseId) &&
        isHorizon(scope.horizonDays) && (scope.productId === undefined || isId(scope.productId)));
    return useQuery({
        ...policy,
        queryKey: ["stock-forecast", "analysis", ...identity,
            scope?.warehouseId ?? null, scope?.horizonDays ?? null, scope?.productId ?? null],
        queryFn: ({ signal }) => {
            if (!authorized || !scope) throw new Error("Forecast unavailable.");
            return fetchStockForecast(scope, signal);
        },
        enabled: authorized,
    });
}
