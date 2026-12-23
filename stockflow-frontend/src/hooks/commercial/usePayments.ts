import {
    useQuery,
    useMutation,
    useQueryClient,
} from "@tanstack/react-query";

import {
    paymentApi,
} from "../../api/commercial";

import type {
    InvoicePaymentRequest,
    PurchasePaymentRequest,
} from "../../types/commercial";

import { commercialKeys } from "./commercial.keys";

// ==========================================
// INVOICE PAYMENT HISTORY
// ==========================================

export function useInvoicePayments(
    invoiceId: number,
    enabled = true
) {
    return useQuery({
        queryKey: commercialKeys.payments.byInvoice(invoiceId),

        queryFn: () =>
            paymentApi.getInvoicePayments(invoiceId),

        enabled:
            enabled &&
            Number.isSafeInteger(invoiceId) &&
            invoiceId > 0,
    });
}

// ==========================================
// PURCHASE PAYMENT HISTORY
// ==========================================

export function usePurchasePayments(
    purchaseId: number,
    enabled = true
) {
    return useQuery({
        queryKey: commercialKeys.payments.byPurchase(purchaseId),

        queryFn: () =>
            paymentApi.getPurchasePayments(purchaseId),

        enabled:
            enabled &&
            Number.isSafeInteger(purchaseId) &&
            purchaseId > 0,
    });
}

// ==========================================
// PAYMENT DETAILS
// ==========================================

export function usePayment(
    id: number,
    enabled = true
) {
    return useQuery({
        queryKey: commercialKeys.payments.detail(id),
        queryFn: () => paymentApi.getById(id),
        enabled: enabled && Number.isSafeInteger(id) && id > 0,
    });
}

export function useInvoicePayment(
    id: number,
    enabled = true
) {
    return useQuery({
        queryKey: commercialKeys.payments.invoicePayment(id),
        queryFn: () => paymentApi.getInvoicePayment(id),
        enabled: enabled && Number.isSafeInteger(id) && id > 0,
    });
}

// ==========================================
// RECORD CUSTOMER PAYMENT
// ==========================================

export function usePayInvoice() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({
                         invoiceId,
                         request,
                     }: {
            invoiceId: number;
            request: InvoicePaymentRequest;
        }) => paymentApi.payInvoice(invoiceId, request),

        retry: false,

        onSuccess: async () => {
            await Promise.all([
                queryClient.invalidateQueries({
                    queryKey: commercialKeys.payments.all,
                }),

                queryClient.invalidateQueries({
                    queryKey: commercialKeys.invoices.all,
                }),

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
// RECORD SUPPLIER PAYMENT
// ==========================================

export function usePayPurchase() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({
                         purchaseId,
                         request,
                     }: {
            purchaseId: number;
            request: PurchasePaymentRequest;
        }) => paymentApi.payPurchase(purchaseId, request),

        retry: false,

        onSuccess: async () => {
            await Promise.all([
                queryClient.invalidateQueries({
                    queryKey: commercialKeys.payments.all,
                }),

                queryClient.invalidateQueries({
                    queryKey: commercialKeys.purchases.all,
                }),
            ]);
        },
    });
}