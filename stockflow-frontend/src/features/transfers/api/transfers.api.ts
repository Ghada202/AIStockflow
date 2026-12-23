import { api } from "../../../lib/axios";

import type {
    StockTransferRequest,
    StockTransferResponse,
    TransferStatus,
    PageResponse,
    PaginationParams,
} from "../../../types";

const BASE = "/transfers";

export const transfersApi = {
    async getAll(params?: PaginationParams) {
        const { data } =
            await api.get<PageResponse<StockTransferResponse>>(
                BASE,
                { params }
            );

        return data;
    },

    async getById(id: number) {
        const { data } =
            await api.get<StockTransferResponse>(
                `${BASE}/${id}`
            );

        return data;
    },

    async getByReference(reference: string) {
        const { data } =
            await api.get<StockTransferResponse>(
                `${BASE}/reference/${encodeURIComponent(reference)}`
            );

        return data;
    },

    async getByStatus(
        status: TransferStatus,
        params?: PaginationParams
    ) {
        const { data } =
            await api.get<PageResponse<StockTransferResponse>>(
                `${BASE}/status/${status}`,
                { params }
            );

        return data;
    },

    async getByWarehouse(
        warehouseId: number,
        params?: PaginationParams
    ) {
        const { data } =
            await api.get<PageResponse<StockTransferResponse>>(
                `${BASE}/warehouse/${warehouseId}`,
                { params }
            );

        return data;
    },

    async getHistory(params?: PaginationParams) {
        const { data } =
            await api.get<PageResponse<StockTransferResponse>>(
                `${BASE}/history`,
                { params }
            );

        return data;
    },

    async create(request: StockTransferRequest) {
        const { data } =
            await api.post<StockTransferResponse>(
                BASE,
                request
            );

        return data;
    },

    async complete(id: number) {
        const { data } =
            await api.patch<StockTransferResponse>(
                `${BASE}/${id}/complete`
            );

        return data;
    },

    async cancel(id: number) {
        const { data } =
            await api.patch<StockTransferResponse>(
                `${BASE}/${id}/cancel`
            );

        return data;
    },

    async getCounts() {
        const [total, pending, completed, cancelled] =
            await Promise.all([
                api.get<number>(`${BASE}/count`),
                api.get<number>(`${BASE}/count/pending`),
                api.get<number>(`${BASE}/count/completed`),
                api.get<number>(`${BASE}/count/cancelled`),
            ]);

        return {
            total: total.data,
            pending: pending.data,
            completed: completed.data,
            cancelled: cancelled.data,
        };
    },
};