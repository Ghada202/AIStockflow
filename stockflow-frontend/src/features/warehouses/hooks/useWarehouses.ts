import {
    useQuery,
    useMutation,
    useQueryClient,
} from "@tanstack/react-query";

import { toast } from "sonner";

import { warehousesApi } from "../api/warehouses.api";

import { queryKeys } from "../../../lib/queryKeys";

import { getErrorMessage } from "../../../lib/errors";

import type { Role } from "../../../types";

import type {
    WarehouseRequest,
} from "../../../types";

export type WarehouseFilter =
    "all" | "active" | "archived";

function isManagement(role?: Role) {
    return (
        role === "ROLE_ADMIN" ||
        role === "ROLE_MANAGER"
    );
}

export function useWarehouses(
    role?: Role,
    filter: WarehouseFilter = "all"
) {
    return useQuery({
        queryKey: [
            ...queryKeys.warehouses.all,
            "list",
            role,
            filter,
        ],

        queryFn: () => {
            switch (filter) {
                case "active":
                    return warehousesApi.getActive();

                case "archived":
                    return warehousesApi.getArchived();

                default:
                    return warehousesApi.getAll();
            }
        },

        enabled: isManagement(role),
        staleTime: 30_000,
    });
}

export function useWarehouseSummaries(
    enabled = true,
    userId?: number
) {
    return useQuery({
        queryKey: [
            ...queryKeys.warehouses.summaries,
            userId,
        ],

        queryFn: () => warehousesApi.getSummaries(),

        enabled,
        staleTime: 60_000,
    });
}

export function useWarehouseDetails(
    id: number,
    role?: Role
) {
    return useQuery({
        queryKey: [
            ...queryKeys.warehouses.all,
            "detail",
            id,
            role,
        ],

        queryFn: () => warehousesApi.getById(id),

        enabled:
            Number.isSafeInteger(id) &&
            id > 0 &&
            isManagement(role),

        staleTime: 30_000,
    });
}

function useWarehouseInvalidation() {
    const queryClient = useQueryClient();

    return async () => {
        await Promise.all([
            queryClient.invalidateQueries({
                queryKey: queryKeys.warehouses.all,
            }),

            queryClient.invalidateQueries({
                queryKey: queryKeys.dashboard.all,
            }),

            queryClient.invalidateQueries({
                queryKey: queryKeys.warehouseStocks.all,
            }),

            queryClient.invalidateQueries({
                queryKey: queryKeys.notifications.all,
            }),

            queryClient.invalidateQueries({
                queryKey: queryKeys.transfers.all,
            }),
        ]);
    };
}

export function useCreateWarehouse() {
    const invalidate = useWarehouseInvalidation();

    return useMutation({
        mutationFn: (request: WarehouseRequest) =>
            warehousesApi.create(request),

        onSuccess: async () => {
            await invalidate();
            toast.success("Warehouse created successfully");
        },

        onError: (error) => {
            toast.error(getErrorMessage(error));
        },
    });
}

export function useUpdateWarehouse() {
    const invalidate = useWarehouseInvalidation();

    return useMutation({
        mutationFn: ({
                         id,
                         request,
                     }: {
            id: number;
            request: WarehouseRequest;
        }) => warehousesApi.update(id, request),

        onSuccess: async () => {
            await invalidate();
            toast.success("Warehouse updated successfully");
        },

        onError: (error) => {
            toast.error(getErrorMessage(error));
        },
    });
}

export function useArchiveWarehouse() {
    const invalidate = useWarehouseInvalidation();

    return useMutation({
        mutationFn: (id: number) =>
            warehousesApi.archive(id),

        onSuccess: async () => {
            await invalidate();
            toast.success("Warehouse archived");
        },

        onError: (error) => {
            toast.error(getErrorMessage(error));
        },
    });
}

export function useRestoreWarehouse() {
    const invalidate = useWarehouseInvalidation();

    return useMutation({
        mutationFn: (id: number) =>
            warehousesApi.restore(id),

        onSuccess: async () => {
            await invalidate();
            toast.success("Warehouse restored");
        },

        onError: (error) => {
            toast.error(getErrorMessage(error));
        },
    });
}

export function useSetDefaultWarehouse() {
    const invalidate = useWarehouseInvalidation();

    return useMutation({
        mutationFn: (id: number) =>
            warehousesApi.setDefault(id),

        onSuccess: async () => {
            await invalidate();
            toast.success("Default warehouse updated");
        },

        onError: (error) => {
            toast.error(getErrorMessage(error));
        },
    });
}