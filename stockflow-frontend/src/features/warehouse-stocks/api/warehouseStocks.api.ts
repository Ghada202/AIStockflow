import { api } from "../../../lib/axios";

import type {
    WarehouseStockRequest,
    WarehouseStockResponse,
    WarehouseStockSummaryResponse,
    WarehouseStockMovementRequest,
    WarehouseStockAdjustmentRequest,
    WarehouseMinStockRequest,
} from "../../../types";

const BASE = "/warehouse-stocks";

export const warehouseStocksApi = {
    async create(request: WarehouseStockRequest) {
        const { data } =
            await api.post<WarehouseStockResponse>(
                BASE,
                request
            );

        return data;
    },

    async getByWarehouse(warehouseId: number) {
        const { data } =
            await api.get<WarehouseStockResponse[]>(
                `${BASE}/warehouse/${warehouseId}`
            );

        return data;
    },

    async getWarehouseSummaries(warehouseId: number) {
        const { data } =
            await api.get<WarehouseStockSummaryResponse[]>(
                `${BASE}/warehouse/${warehouseId}/summary`
            );

        return data;
    },

    async getProductSummaries(productId: number) {
        const { data } =
            await api.get<WarehouseStockSummaryResponse[]>(
                `${BASE}/product/${productId}/summary`
            );

        return data;
    },

    async searchSummaries(
        warehouseId: number,
        keyword: string
    ) {
        const { data } =
            await api.get<WarehouseStockSummaryResponse[]>(
                `${BASE}/warehouse/${warehouseId}/search/summary`,
                { params: { keyword } }
            );

        return data;
    },

    async entry(
        warehouseId: number,
        request: WarehouseStockMovementRequest
    ) {
        const { data } = await api.post(
            `${BASE}/warehouse/${warehouseId}/entry`,
            request
        );

        return data;
    },

    async exit(
        warehouseId: number,
        request: WarehouseStockMovementRequest
    ) {
        const { data } = await api.post(
            `${BASE}/warehouse/${warehouseId}/exit`,
            request
        );

        return data;
    },

    async adjust(
        warehouseId: number,
        request: WarehouseStockAdjustmentRequest
    ) {
        const { data } = await api.post(
            `${BASE}/warehouse/${warehouseId}/adjust`,
            request
        );

        return data;
    },

    async updateMinStock(
        warehouseId: number,
        productId: number,
        request: WarehouseMinStockRequest
    ) {
        const { data } = await api.patch(
            `${BASE}/warehouse/${warehouseId}/product/${productId}/min-stock`,
            request
        );

        return data;
    },

    async getLowStock(warehouseId?: number) {
        const path = warehouseId
            ? `${BASE}/warehouse/${warehouseId}/low-stock`
            : `${BASE}/low-stock`;

        const { data } =
            await api.get<WarehouseStockResponse[]>(path);

        return data;
    },

    async getOutOfStock(warehouseId?: number) {
        const path = warehouseId
            ? `${BASE}/warehouse/${warehouseId}/out-of-stock`
            : `${BASE}/out-of-stock`;

        const { data } =
            await api.get<WarehouseStockResponse[]>(path);

        return data;
    },
};