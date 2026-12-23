import {
    useQuery,
    useMutation,
    useQueryClient,
    keepPreviousData,
} from "@tanstack/react-query";

import {
    purchaseOrderApi,
} from "../../api/commercial";

import type {
    PurchaseOrderSearchParams,
} from "../../api/commercial";

import type {
    PurchaseOrderRequest,
} from "../../types/commercial";

import { commercialKeys } from "./commercial.keys";

// ==========================================
// QUERIES
// ==========================================

export function usePurchaseOrders(
    params?: PurchaseOrderSearchParams,
    enabled = true
) {
    return useQuery({
        queryKey: commercialKeys.purchases.list(params),
        queryFn: () => purchaseOrderApi.search(params),
        placeholderData: keepPreviousData,
        enabled,
    });
}

export function usePurchaseOrderSummaries(
    params?: PurchaseOrderSearchParams,
    enabled = true
) {
    return useQuery({
        queryKey: commercialKeys.purchases.summaries(params),
        queryFn: () => purchaseOrderApi.searchSummaries(params),
        placeholderData: keepPreviousData,
        enabled,
    });
}

export function usePurchaseOrder(
    id: number,
    enabled = true
) {
    return useQuery({
        queryKey: commercialKeys.purchases.detail(id),
        queryFn: () => purchaseOrderApi.getById(id),
        enabled: enabled && Number.isSafeInteger(id) && id > 0,
    });
}

export function usePurchaseOrderSummary(
    id: number,
    enabled = true
) {
    return useQuery({
        queryKey: commercialKeys.purchases.summary(id),
        queryFn: () => purchaseOrderApi.getSummary(id),
        enabled: enabled && Number.isSafeInteger(id) && id > 0,
    });
}

// ==========================================
// CREATE
// ==========================================

export function useCreatePurchaseOrder() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (request: PurchaseOrderRequest) =>
            purchaseOrderApi.create(request),

        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: commercialKeys.purchases.all,
            });
        },
    });
}

// ==========================================
// UPDATE
// ==========================================

export function useUpdatePurchaseOrder() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({
                         id,
                         request,
                     }: {
            id: number;
            request: PurchaseOrderRequest;
        }) => purchaseOrderApi.update(id, request),

        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: commercialKeys.purchases.all,
            });
        },
    });
}

// ==========================================
// CONFIRM
// ==========================================

export function useConfirmPurchaseOrder() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (id: number) =>
            purchaseOrderApi.confirm(id),

        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: commercialKeys.purchases.all,
            });
        },
    });
}

// ==========================================
// CANCEL
// ==========================================

export function useCancelPurchaseOrder() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (id: number) =>
            purchaseOrderApi.cancel(id),

        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: commercialKeys.purchases.all,
            });
        },
    });
}