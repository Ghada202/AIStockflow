import {
    useQuery,
    useMutation,
    keepPreviousData,
} from "@tanstack/react-query";

import {
    invoiceApi,
} from "../../api/commercial";

import type {
    InvoiceSearchParams,
} from "../../api/commercial";

import { commercialKeys } from "./commercial.keys";

// ==========================================
// INVOICE LIST
// ==========================================

export function useInvoices(
    params?: InvoiceSearchParams,
    enabled = true
) {
    return useQuery({
        queryKey: commercialKeys.invoices.list(params),
        queryFn: () => invoiceApi.search(params),
        placeholderData: keepPreviousData,
        enabled,
    });
}

// ==========================================
// INVOICE DETAILS
// ==========================================

export function useInvoice(
    id: number,
    enabled = true
) {
    return useQuery({
        queryKey: commercialKeys.invoices.detail(id),
        queryFn: () => invoiceApi.getById(id),
        enabled: enabled && Number.isSafeInteger(id) && id > 0,
    });
}

// ==========================================
// INVOICE BY SALE
// ==========================================

export function useInvoiceBySale(
    saleId: number,
    enabled = true
) {
    return useQuery({
        queryKey: commercialKeys.invoices.bySale(saleId),

        queryFn: () =>
            invoiceApi.getBySale(saleId),

        enabled:
            enabled &&
            Number.isSafeInteger(saleId) &&
            saleId > 0,
    });
}

// ==========================================
// PDF DOWNLOAD
// ==========================================

export function useDownloadInvoicePdf() {
    return useMutation({
        mutationFn: (id: number) =>
            invoiceApi.downloadPdf(id),

        retry: false,
    });
}