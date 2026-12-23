
import {
    useQuery,
    useMutation,
    useQueryClient,
} from "@tanstack/react-query";

import { toast } from "sonner";

import type {
    Role,
    ProductRequest,
} from "../../../types";

import { queryKeys } from "../../../lib/queryKeys";
import { getErrorMessage } from "../../../lib/errors";

import {
    productsApi,
    isProductManagement,
} from "../api/products.api";

export function useProducts(role?: Role) {
    return useQuery({
        queryKey: [
            ...queryKeys.products.all,
            "catalogue",
            role,
        ],
        queryFn: () => productsApi.getAll(role!),
        enabled: !!role,
        staleTime: 30_000,
    });
}

export function useProductDetails(
    id: number,
    role?: Role
) {
    return useQuery({
        queryKey: [
            ...queryKeys.products.all,
            "details",
            id,
            role,
        ],
        queryFn: () =>
            productsApi.getById(id, role!),

        enabled:
            !!role &&
            Number.isSafeInteger(id) &&
            id > 0,

        staleTime: 30_000,
    });
}

export function useProductWarehouseStocks(
    id: number,
    role?: Role
) {
    return useQuery({
        queryKey: [
            ...queryKeys.warehouseStocks.all,
            "product-distribution",
            id,
            role,
        ],

        queryFn: () =>
            productsApi.getWarehouseStocks(id),

        enabled:
            !!role &&
            Number.isSafeInteger(id) &&
            id > 0,

        staleTime: 15_000,
        refetchInterval: 30_000,
    });
}

export function useProductCategories(role?: Role) {
    return useQuery({
        queryKey: [
            ...queryKeys.categories.all,
            "product-options",
            role,
        ],
        queryFn: productsApi.getCategories,
        enabled: isProductManagement(role),
        staleTime: 60_000,
    });
}

export function useProductSuppliers(role?: Role) {
    return useQuery({
        queryKey: [
            ...queryKeys.suppliers.all,
            "product-options",
            role,
        ],
        queryFn: productsApi.getSuppliers,
        enabled: isProductManagement(role),
        staleTime: 60_000,
    });
}

function useProductInvalidation() {
    const queryClient = useQueryClient();

    return async () => {
        await Promise.all([
            queryClient.invalidateQueries({
                queryKey: queryKeys.products.all,
            }),
            queryClient.invalidateQueries({
                queryKey: queryKeys.warehouseStocks.all,
            }),
            queryClient.invalidateQueries({
                queryKey: queryKeys.warehouses.all,
            }),
            queryClient.invalidateQueries({
                queryKey: queryKeys.dashboard.all,
            }),
            queryClient.invalidateQueries({
                queryKey: queryKeys.notifications.all,
            }),
            queryClient.invalidateQueries({
                queryKey: queryKeys.categories.all,
            }),
            queryClient.invalidateQueries({
                queryKey: queryKeys.suppliers.all,
            }),
            queryClient.invalidateQueries({
                queryKey: queryKeys.transfers.all,
            }),
        ]);
    };
}

export function useCreateProduct() {
    const invalidate = useProductInvalidation();

    return useMutation({
        mutationFn: productsApi.create,

        onSuccess: async () => {
            await invalidate();
            toast.success("Product created successfully");
        },

        onError: (error) => {
            toast.error(getErrorMessage(error));
        },
    });
}

export function useUpdateProduct() {
    const invalidate = useProductInvalidation();

    return useMutation({
        mutationFn: ({
                         id,
                         request,
                     }: {
            id: number;
            request: ProductRequest;
        }) => productsApi.update(id, request),

        onSuccess: async () => {
            await invalidate();
            toast.success("Product updated successfully");
        },

        onError: (error) => {
            toast.error(getErrorMessage(error));
        },
    });
}

export function useRemoveProduct() {
    const invalidate = useProductInvalidation();

    return useMutation({
        mutationFn: productsApi.remove,

        onSuccess: async () => {
            await invalidate();
            toast.success("Product removed successfully");
        },

        onError: (error) => {
            toast.error(getErrorMessage(error));
        },
    });
}
