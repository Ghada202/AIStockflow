import { api } from "../../lib/axios";

import type {
    EntityId,
    PageRequest,
    PageResponse,
    CustomerRequest,
    CustomerResponse,
    CustomerSummaryResponse,
} from "../../types/commercial";

const BASE = "/customers";

export interface CustomerSearchParams
    extends Partial<PageRequest> {
    keyword?: string;
    active?: boolean;
}

export interface CustomerSummarySearchParams
    extends Partial<PageRequest> {
    keyword?: string;
}

export const customerApi = {
    async search(
        params?: CustomerSearchParams
    ): Promise<PageResponse<CustomerResponse>> {
        const { data } = await api.get<
            PageResponse<CustomerResponse>
        >(BASE, { params });

        return data;
    },

    async searchActive(
        params?: CustomerSummarySearchParams
    ): Promise<PageResponse<CustomerSummaryResponse>> {
        const { data } = await api.get<
            PageResponse<CustomerSummaryResponse>
        >(`${BASE}/summaries`, { params });

        return data;
    },

    async getById(
        id: EntityId
    ): Promise<CustomerResponse> {
        const { data } = await api.get<CustomerResponse>(
            `${BASE}/${id}`
        );

        return data;
    },

    async getSummary(
        id: EntityId
    ): Promise<CustomerSummaryResponse> {
        const { data } =
            await api.get<CustomerSummaryResponse>(
                `${BASE}/${id}/summary`
            );

        return data;
    },

    async create(
        request: CustomerRequest
    ): Promise<CustomerResponse> {
        const { data } = await api.post<CustomerResponse>(
            BASE,
            request
        );

        return data;
    },

    async update(
        id: EntityId,
        request: CustomerRequest
    ): Promise<CustomerResponse> {
        const { data } = await api.put<CustomerResponse>(
            `${BASE}/${id}`,
            request
        );

        return data;
    },

    async archive(
        id: EntityId
    ): Promise<CustomerResponse> {
        const { data } = await api.patch<CustomerResponse>(
            `${BASE}/${id}/archive`
        );

        return data;
    },

    async restore(
        id: EntityId
    ): Promise<CustomerResponse> {
        const { data } = await api.patch<CustomerResponse>(
            `${BASE}/${id}/restore`
        );

        return data;
    },
};