import {
    useQuery,
    useMutation,
    useQueryClient,
} from "@tanstack/react-query";

import { toast } from "sonner";

import { transfersApi } from "../api/transfers.api";
import { queryKeys } from "../../../lib/queryKeys";
import { getErrorMessage } from "../../../lib/errors";

import type {
    Role,
    TransferStatus,
    StockTransferRequest,
    PaginationParams,
} from "../../../types";

export interface TransferFilters
    extends PaginationParams {
    status?: TransferStatus;
    warehouseId?: number;
}

export function canManageTransfers(role?: Role) {
    return (
        role === "ROLE_ADMIN" ||
        role === "ROLE_MANAGER"
    );
}

export function useTransfers(
    role?: Role,
    filters: TransferFilters = {}
) {
    const {
        status,
        warehouseId,
        ...params
    } = filters;

    return useQuery({
        queryKey: [
            ...queryKeys.transfers.all,
            "list",
            role,
            filters,
        ],

        queryFn: () => {
            if (status) {
                return transfersApi.getByStatus(
                    status,
                    params
                );
            }

            if (warehouseId) {
                return transfersApi.getByWarehouse(
                    warehouseId,
                    params
                );
            }

            return transfersApi.getAll(params);
        },

        enabled: canManageTransfers(role),
        staleTime: 15_000,
    });
}

export function useTransferDetails(
    id: number,
    role?: Role
) {
    return useQuery({
        queryKey: [
            ...queryKeys.transfers.all,
            "detail",
            id,
            role,
        ],

        queryFn: () => transfersApi.getById(id),

        enabled:
            canManageTransfers(role) &&
            Number.isSafeInteger(id) &&
            id > 0,

        refetchInterval: 30_000,
    });
}

export function useTransferCounts(role?: Role) {
    return useQuery({
        queryKey: [
            ...queryKeys.transfers.all,
            "counts",
            role,
        ],

        queryFn: transfersApi.getCounts,

        enabled: canManageTransfers(role),
        refetchInterval: 30_000,
    });
}

function useTransferInvalidation() {
    const queryClient = useQueryClient();

    return async () => {
        await Promise.all([
            queryKeys.transfers.all,
            queryKeys.warehouseStocks.all,
            queryKeys.warehouses.all,
            queryKeys.products.all,
            queryKeys.movements.all,
            queryKeys.dashboard.all,
            queryKeys.notifications.all,
        ].map((queryKey) =>
            queryClient.invalidateQueries({ queryKey })
        ));
    };
}

export function useCreateTransfer() {
    const invalidate = useTransferInvalidation();

    return useMutation({
        mutationFn: (request: StockTransferRequest) =>
            transfersApi.create(request),

        onSuccess: async () => {
            await invalidate();
            toast.success("Transfer created successfully");
        },

        onError: (error) => {
            toast.error(getErrorMessage(error));
        },
    });
}

export function useCompleteTransfer() {
    const invalidate = useTransferInvalidation();

    return useMutation({
        mutationFn: (id: number) =>
            transfersApi.complete(id),

        onSuccess: async () => {
            await invalidate();
            toast.success("Transfer completed successfully");
        },

        onError: (error) => {
            toast.error(getErrorMessage(error));
        },
    });
}

export function useCancelTransfer() {
    const invalidate = useTransferInvalidation();

    return useMutation({
        mutationFn: (id: number) =>
            transfersApi.cancel(id),

        onSuccess: async () => {
            await invalidate();
            toast.success("Transfer cancelled successfully");
        },

        onError: (error) => {
            toast.error(getErrorMessage(error));
        },
    });
}