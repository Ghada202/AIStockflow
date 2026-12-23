
import { api } from "../../../lib/axios";

import type {
    ProductRequest,
    ProductResponse,
    CategoryResponse,
    SupplierResponse,
    WarehouseStockSummaryResponse,
    Role,
} from "../../../types";

import { ROLES } from "../../../config/permissions";

export type ProductSummary = Pick<
    ProductResponse,
    | "id"
    | "sku"
    | "name"
    | "description"
    | "barcode"
    | "imageUrl"
    | "categoryId"
    | "categoryName"
    | "quantity"
    | "minStock"
    | "stockStatus"
    | "active"
>;

export type ProductRow =
    | ProductResponse
    | ProductSummary;

export function isProductManagement(role?: Role) {
    return (
        role === ROLES.ADMIN ||
        role === ROLES.MANAGER
    );
}

export const productsApi = {
    async getAll(role: Role): Promise<ProductRow[]> {
        const path = isProductManagement(role)
            ? "/products"
            : "/products/summary";

        const { data } =
            await api.get<ProductRow[]>(path);

        return data;
    },

    async getActive(): Promise<ProductResponse[]> {
        const { data } =
            await api.get<ProductResponse[]>(
                "/products/active"
            );

        return data;
    },

    async getById(
        id: number,
        role: Role
    ): Promise<ProductRow> {
        const path = isProductManagement(role)
            ? `/products/${id}`
            : `/products/${id}/summary`;

        const { data } =
            await api.get<ProductRow>(path);

        return data;
    },

    async create(
        request: ProductRequest
    ): Promise<ProductResponse> {
        const { data } =
            await api.post<ProductResponse>(
                "/products",
                request
            );

        return data;
    },

    async update(
        id: number,
        request: ProductRequest
    ): Promise<ProductResponse> {
        const { data } =
            await api.put<ProductResponse>(
                `/products/${id}`,
                request
            );

        return data;
    },

    async remove(id: number): Promise<void> {
        await api.delete(`/products/${id}`);
    },

    async getCategories(): Promise<CategoryResponse[]> {
        const { data } =
            await api.get<CategoryResponse[]>(
                "/categories"
            );

        return data.filter(
            (category) => category.active
        );
    },

    async getSuppliers(): Promise<SupplierResponse[]> {
        const { data } =
            await api.get<SupplierResponse[]>(
                "/suppliers"
            );

        return data.filter(
            (supplier) => supplier.active
        );
    },

    async getWarehouseStocks(
        productId: number
    ): Promise<WarehouseStockSummaryResponse[]> {
        const { data } =
            await api.get<
                WarehouseStockSummaryResponse[]
            >(
                `/warehouse-stocks/product/${productId}/summary`
            );

        return data;
    },
};
