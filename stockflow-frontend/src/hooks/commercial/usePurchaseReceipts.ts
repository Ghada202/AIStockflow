import {
    useQuery,
    useMutation,
    useQueryClient,
} from "@tanstack/react-query";

import {
    purchaseReceiptApi,
} from "../../api/commercial";

import type {
    PurchaseReceiptRequest,
} from "../../types/commercial";

import { commercialKeys } from "./commercial.keys";

// ==========================================
// QUERIES
// ==========================================

export function usePurchaseReceipts(
    purchaseId: number,
    enabled = true
) {
    return useQuery({
        queryKey: commercialKeys.receipts.byPurchase(purchaseId),

        queryFn: () =>
            purchaseReceiptApi.getByPurchase(purchaseId),

        enabled:
            enabled &&
            Number.isSafeInteger(purchaseId) &&
            purchaseId > 0,
    });
}

export function usePurchaseReceipt(
    id: number,
    enabled = true
) {
    return useQuery({
        queryKey: commercialKeys.receipts.detail(id),
        queryFn: () => purchaseReceiptApi.getById(id),
        enabled: enabled && Number.isSafeInteger(id) && id > 0,
    });
}

// ==========================================
// RECEIVE PURCHASE
// ==========================================

export function useReceivePurchase() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({
                         purchaseId,
                         request,
                     }: {
            purchaseId: number;
            request: PurchaseReceiptRequest;
        }) => purchaseReceiptApi.receive(
            purchaseId,
            request
        ),

        retry: false,

        onSuccess: async () => {
            await queryClient.invalidateQueries();
        },
    });
}