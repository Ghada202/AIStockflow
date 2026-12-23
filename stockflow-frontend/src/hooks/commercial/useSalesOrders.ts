import {
    useQuery,
    useMutation,
    useQueryClient,
    keepPreviousData,
} from "@tanstack/react-query";

import {
    salesOrderApi,
} from "../../api/commercial";

import type {
    SalesOrderSearchParams,
} from "../../api/commercial";

import type {
    SalesOrderRequest,
} from "../../types/commercial";

import { commercialKeys } from "./commercial.keys";

// ==========================================
// QUERIES
// ==========================================

export function useSalesOrders(
    params?: SalesOrderSearchParams,
    enabled = true
) {
    return useQuery({
        queryKey: commercialKeys.sales.list(params),
        queryFn: () => salesOrderApi.search(params),
        placeholderData: keepPreviousData,
        enabled,
    });
}

export function useSalesOrder(
    id: number,
    enabled = true
) {
    return useQuery({
        queryKey: commercialKeys.sales.detail(id),
        queryFn: () => salesOrderApi.getById(id),
        enabled: enabled && Number.isSafeInteger(id) && id > 0,
    });
}

// ==========================================
// CREATE
// ==========================================

export function useCreateSalesOrder() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (request: SalesOrderRequest) =>
            salesOrderApi.create(request),

        onSuccess: async () => {
            await Promise.all([
                queryClient.invalidateQueries({
                    queryKey: commercialKeys.sales.all,
                }),

                queryClient.invalidateQueries({
                    queryKey: commercialKeys.salesManagement.all,
                }),
            ]);
        },
    });
}

// ==========================================
// UPDATE
// ==========================================

export function useUpdateSalesOrder() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({
                         id,
                         request,
                     }: {
            id: number;
            request: SalesOrderRequest;
        }) => salesOrderApi.update(id, request),

        onSuccess: async () => {
            await Promise.all([
                queryClient.invalidateQueries({
                    queryKey: commercialKeys.sales.all,
                }),

                queryClient.invalidateQueries({
                    queryKey: commercialKeys.salesManagement.all,
                }),
            ]);
        },
    });
}

// ==========================================
// CONFIRM
// ==========================================

export function useConfirmSalesOrder() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (id: number) =>
            salesOrderApi.confirm(id),

        retry: false,

        onSuccess: async () => {
            await queryClient.invalidateQueries();
        },
    });
}

// ==========================================
// CANCEL
// ==========================================

export function useCancelSalesOrder() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (id: number) =>
            salesOrderApi.cancel(id),

        onSuccess: async () => {
            await Promise.all([
                queryClient.invalidateQueries({
                    queryKey: commercialKeys.sales.all,
                }),

                queryClient.invalidateQueries({
                    queryKey: commercialKeys.salesManagement.all,
                }),
            ]);
        },
    });
}