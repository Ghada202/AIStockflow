import { api } from "../../lib/axios";

import type {
    EntityId,
    PageRequest,
    PageResponse,
    SalesOrderRequest,
    SalesOrderResponse,
    SalesSearchRequest,
} from "../../types/commercial";

const BASE = "/sales-orders";

export type SalesOrderSearchParams =
    SalesSearchRequest & Partial<PageRequest>;

export const salesOrderApi = {
    async search(
        params?: SalesOrderSearchParams
    ): Promise<PageResponse<SalesOrderResponse>> {
        const { data } = await api.get<
            PageResponse<SalesOrderResponse>
        >(BASE, { params });

        return data;
    },

    async getById(
        id: EntityId
    ): Promise<SalesOrderResponse> {
        const { data } =
            await api.get<SalesOrderResponse>(
                `${BASE}/${id}`
            );

        return data;
    },

    async create(
        request: SalesOrderRequest
    ): Promise<SalesOrderResponse> {
        const { data } =
            await api.post<SalesOrderResponse>(
                BASE,
                request
            );

        return data;
    },

    async update(
        id: EntityId,
        request: SalesOrderRequest
    ): Promise<SalesOrderResponse> {
        const { data } =
            await api.put<SalesOrderResponse>(
                `${BASE}/${id}`,
                request
            );

        return data;
    },

    async confirm(
        id: EntityId
    ): Promise<SalesOrderResponse> {
        const { data } =
            await api.patch<SalesOrderResponse>(
                `${BASE}/${id}/confirm`
            );

        return data;
    },

    async cancel(
        id: EntityId
    ): Promise<SalesOrderResponse> {
        const { data } =
            await api.patch<SalesOrderResponse>(
                `${BASE}/${id}/cancel`
            );

        return data;
    },
};