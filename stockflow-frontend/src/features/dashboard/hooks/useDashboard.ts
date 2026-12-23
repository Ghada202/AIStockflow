import { useQuery } from "@tanstack/react-query";

import { dashboardApi } from "../api/dashboard.api";

import { queryKeys } from "../../../lib/queryKeys";

import type { Role } from "../../../types";

import type {
    DateRangeParams,
} from "../../../types";

export function useGlobalDashboard(
    role?: Role,
    params?: DateRangeParams
) {
    const enabled =
        role === "ROLE_ADMIN" ||
        role === "ROLE_MANAGER";

    return useQuery({
        queryKey: [
            ...queryKeys.dashboard.all,
            "global",
            role,
            params,
        ],
        queryFn: () => dashboardApi.getGlobal(params),
        enabled,
        staleTime: 30_000,
        refetchInterval: 60_000,
    });
}

export function useEmployeeDashboard(
    enabled = true
) {
    return useQuery({
        queryKey: queryKeys.dashboard.employee,
        queryFn: () => dashboardApi.getEmployee(),
        enabled,
        staleTime: 30_000,
        refetchInterval: 60_000,
    });
}

export function useWarehouseDashboard(
    warehouseId: number | null,
    role?: Role
) {
    const enabled =
        warehouseId !== null &&
        warehouseId > 0 &&
        (
            role === "ROLE_ADMIN" ||
            role === "ROLE_MANAGER"
        );

    return useQuery({
        queryKey: [
            ...queryKeys.dashboard.all,
            "warehouse",
            warehouseId,
            role,
        ],
        queryFn: () =>
            dashboardApi.getWarehouse(warehouseId!),
        enabled,
        staleTime: 30_000,
    });
}

export function useDashboardMovements(
    warehouseId: number | null,
    params?: DateRangeParams,
    enabled = true
) {
    return useQuery({
        queryKey: [
            ...queryKeys.dashboard.all,
            "movements",
            warehouseId,
            params,
        ],
        queryFn: () =>
            warehouseId === null
                ? dashboardApi.getMovements(params)
                : dashboardApi.getWarehouseMovements(
                    warehouseId,
                    params
                ),
        enabled,
        staleTime: 30_000,
        refetchInterval: 60_000,
    });
}