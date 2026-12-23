import { api } from "../../lib/axios";

import type {
    EntityId,
    PageRequest,
    PageResponse,
    PurchaseOrderRequest,
    PurchaseOrderResponse,
    PurchaseOrderSummaryResponse,
    PurchaseSearchRequest,
} from "../../types/commercial";

const BASE = "/purchase-orders";

export type PurchaseOrderSearchParams =
    PurchaseSearchRequest & Partial<PageRequest>;

export const purchaseOrderApi = {
    async search(
        params?: PurchaseOrderSearchParams
    ): Promise<PageResponse<PurchaseOrderResponse>> {
        const { data } = await api.get<
            PageResponse<PurchaseOrderResponse>
        >(BASE, { params });

        return data;
    },

    async searchSummaries(
        params?: PurchaseOrderSearchParams
    ): Promise<PageResponse<PurchaseOrderSummaryResponse>> {
        const { data } = await api.get<
            PageResponse<PurchaseOrderSummaryResponse>
        >(`${BASE}/summaries`, { params });

        return data;
    },

    async getById(
        id: EntityId
    ): Promise<PurchaseOrderResponse> {
        const { data } =
            await api.get<PurchaseOrderResponse>(
                `${BASE}/${id}`
            );

        return data;
    },

    async getSummary(
        id: EntityId
    ): Promise<PurchaseOrderSummaryResponse> {
        const { data } =
            await api.get<PurchaseOrderSummaryResponse>(
                `${BASE}/${id}/summary`
            );

        return data;
    },

    async create(
        request: PurchaseOrderRequest
    ): Promise<PurchaseOrderResponse> {
        const { data } =
            await api.post<PurchaseOrderResponse>(
                BASE,
                request
            );

        return data;
    },

    async update(
        id: EntityId,
        request: PurchaseOrderRequest
    ): Promise<PurchaseOrderResponse> {
        const { data } =
            await api.put<PurchaseOrderResponse>(
                `${BASE}/${id}`,
                request
            );

        return data;
    },

    async confirm(
        id: EntityId
    ): Promise<PurchaseOrderResponse> {
        const { data } =
            await api.patch<PurchaseOrderResponse>(
                `${BASE}/${id}/confirm`
            );

        return data;
    },

    async cancel(
        id: EntityId
    ): Promise<PurchaseOrderResponse> {
        const { data } =
            await api.patch<PurchaseOrderResponse>(
                `${BASE}/${id}/cancel`
            );

        return data;
    },
};