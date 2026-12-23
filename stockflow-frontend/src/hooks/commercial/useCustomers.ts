import {
    useQuery,
    useMutation,
    useQueryClient,
    keepPreviousData,
} from "@tanstack/react-query";

import {
    customerApi,
} from "../../api/commercial";

import type {
    CustomerSearchParams,
    CustomerSummarySearchParams,
} from "../../api/commercial";

import type {
    CustomerRequest,
} from "../../types/commercial";

import { commercialKeys } from "./commercial.keys";

// ==========================================
// QUERIES
// ==========================================

export function useCustomers(
    params?: CustomerSearchParams,
    enabled = true
) {
    return useQuery({
        queryKey: commercialKeys.customers.list(params),
        queryFn: () => customerApi.search(params),
        placeholderData: keepPreviousData,
        enabled,
    });
}

export function useCustomerSummaries(
    params?: CustomerSummarySearchParams,
    enabled = true
) {
    return useQuery({
        queryKey: commercialKeys.customers.summaries(params),
        queryFn: () => customerApi.searchActive(params),
        placeholderData: keepPreviousData,
        enabled,
    });
}

export function useCustomer(
    id: number,
    enabled = true
) {
    return useQuery({
        queryKey: commercialKeys.customers.detail(id),
        queryFn: () => customerApi.getById(id),
        enabled: enabled && Number.isSafeInteger(id) && id > 0,
    });
}

export function useCustomerSummary(
    id: number,
    enabled = true
) {
    return useQuery({
        queryKey: commercialKeys.customers.summary(id),
        queryFn: () => customerApi.getSummary(id),
        enabled: enabled && Number.isSafeInteger(id) && id > 0,
    });
}

// ==========================================
// CREATE
// ==========================================

export function useCreateCustomer() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (request: CustomerRequest) =>
            customerApi.create(request),

        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: commercialKeys.customers.all,
            });
        },
    });
}

// ==========================================
// UPDATE
// ==========================================

export function useUpdateCustomer() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({
                         id,
                         request,
                     }: {
            id: number;
            request: CustomerRequest;
        }) => customerApi.update(id, request),

        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: commercialKeys.customers.all,
            });
        },
    });
}

// ==========================================
// ARCHIVE
// ==========================================

export function useArchiveCustomer() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (id: number) =>
            customerApi.archive(id),

        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: commercialKeys.customers.all,
            });
        },
    });
}

// ==========================================
// RESTORE
// ==========================================

export function useRestoreCustomer() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (id: number) =>
            customerApi.restore(id),

        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: commercialKeys.customers.all,
            });
        },
    });
}