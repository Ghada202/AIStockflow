import { api } from "../../lib/axios";

import type {
    EntityId,
    PageResponse,
    SalesOrderManagementResponse,
} from "../../types/commercial";

import type {
    SalesOrderSearchParams,
} from "./sales-order.api";

const BASE = "/sales-orders";

export const salesManagementApi = {
    async search(
        params?: SalesOrderSearchParams
    ): Promise<PageResponse<SalesOrderManagementResponse>> {
        const { data } = await api.get<
            PageResponse<SalesOrderManagementResponse>
        >(`${BASE}/management`, { params });

        return data;
    },

    async getById(
        id: EntityId
    ): Promise<SalesOrderManagementResponse> {
        const { data } =
            await api.get<SalesOrderManagementResponse>(
                `${BASE}/${id}/management`
            );

        return data;
    },
};