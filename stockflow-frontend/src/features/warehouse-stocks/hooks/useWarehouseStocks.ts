import {
    useQuery,
    useMutation,
    useQueryClient,
} from "@tanstack/react-query";

import { toast } from "sonner";

import { warehouseStocksApi } from "../api/warehouseStocks.api";
import { queryKeys } from "../../../lib/queryKeys";
import { getErrorMessage } from "../../../lib/errors";

import type {
    Role,
    WarehouseStockSummaryResponse,
    WarehouseStockResponse,
    WarehouseStockMovementRequest,
} from "../../../types";

import type {
    StockOperationValues,
} from "../schemas/stock.schema";

export type StockRow =
    WarehouseStockSummaryResponse |
    WarehouseStockResponse;

export function isStockManagement(role?: Role) {
    return (
        role === "ROLE_ADMIN" ||
        role === "ROLE_MANAGER"
    );
}

export function useWarehouseStocks(
    warehouseId: number | null,
    role?: Role
) {
    return useQuery<StockRow[]>({
        queryKey: [
            ...queryKeys.warehouseStocks.all,
            "warehouse",
            warehouseId,
            role,
        ],

        queryFn: () => {
            if (!warehouseId) {
                throw new Error("Select a warehouse");
            }

            return isStockManagement(role)
                ? warehouseStocksApi.getByWarehouse(warehouseId)
                : warehouseStocksApi.getWarehouseSummaries(
                    warehouseId
                );
        },

        enabled: !!role && !!warehouseId,
        staleTime: 15_000,
    });
}

export function useStockAlerts(
    type: "low" | "out",
    warehouseId: number | null,
    role?: Role
) {
    return useQuery({
        queryKey: [
            ...queryKeys.warehouseStocks.all,
            "alerts",
            type,
            warehouseId,
            role,
        ],

        queryFn: () =>
            type === "low"
                ? warehouseStocksApi.getLowStock(
                    warehouseId ?? undefined
                )
                : warehouseStocksApi.getOutOfStock(
                    warehouseId ?? undefined
                ),

        enabled: isStockManagement(role),

        refetchInterval: 30_000,
    });
}

function useStockInvalidation() {
    const queryClient = useQueryClient();

    return async () => {
        await Promise.all([
            queryKeys.warehouseStocks.all,
            queryKeys.products.all,
            queryKeys.warehouses.all,
            queryKeys.movements.all,
            queryKeys.dashboard.all,
            queryKeys.notifications.all,
            queryKeys.transfers.all,
        ].map((queryKey) =>
            queryClient.invalidateQueries({ queryKey })
        ));
    };
}

export function useStockOperation() {
    const invalidate = useStockInvalidation();

    return useMutation({
        mutationFn: async (
            values: StockOperationValues
        ) => {
            const {
                operation,
                warehouseId,
                productId,
                quantity,
                reason,
            } = values;

            switch (operation) {
                case "ENTRY":
                    return warehouseStocksApi.entry(
                        warehouseId,
                        {
                            productId,
                            quantity,
                            reason: reason || null,
                        }
                    );

                case "EXIT":
                    return warehouseStocksApi.exit(
                        warehouseId,
                        {
                            productId,
                            quantity,
                            reason: reason || null,
                        }
                    );

                case "ADJUSTMENT":
                    return warehouseStocksApi.adjust(
                        warehouseId,
                        {
                            productId,
                            targetQuantity: quantity,
                            reason,
                        }
                    );

                case "MIN_STOCK":
                    return warehouseStocksApi.updateMinStock(
                        warehouseId,
                        productId,
                        { minStock: quantity }
                    );

                case "ASSIGN":
                    return warehouseStocksApi.create({
                        warehouseId,
                        productId,
                        minStock: quantity,
                    });
            }
        },

        onSuccess: async () => {
            await invalidate();
            toast.success("Inventory updated successfully");
        },

        onError: (error) => {
            toast.error(getErrorMessage(error));
        },
    });
}

// Compatibility with previously created hooks.

export function useStockEntry() {
    const invalidate = useStockInvalidation();

    return useMutation({
        mutationFn: ({
                         warehouseId,
                         request,
                     }: {
            warehouseId: number;
            request: WarehouseStockMovementRequest;
        }) => warehouseStocksApi.entry(warehouseId, request),

        onSuccess: invalidate,

        onError: (error) => {
            toast.error(getErrorMessage(error));
        },
    });
}

export function useStockExit() {
    const invalidate = useStockInvalidation();

    return useMutation({
        mutationFn: ({
                         warehouseId,
                         request,
                     }: {
            warehouseId: number;
            request: WarehouseStockMovementRequest;
        }) => warehouseStocksApi.exit(warehouseId, request),

        onSuccess: invalidate,

        onError: (error) => {
            toast.error(getErrorMessage(error));
        },
    });
}