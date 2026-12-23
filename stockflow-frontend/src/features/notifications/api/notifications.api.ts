import { api } from "../../../lib/axios";

import type {
    NotificationResponse,
    NotificationStatsResponse,
    NotificationFilters,
    PaginationParams,
    PageResponse,
} from "../../../types";

const BASE = "/notifications";

export const notificationsApi = {
    async getAll() {
        const { data } =
            await api.get<NotificationResponse[]>(BASE);

        return data;
    },

    async getUnresolved() {
        const { data } =
            await api.get<NotificationResponse[]>(
                `${BASE}/unresolved`
            );

        return data;
    },

    async getPage(params?: PaginationParams) {
        const { data } =
            await api.get<PageResponse<NotificationResponse>>(
                `${BASE}/page`,
                { params }
            );

        return data;
    },

    async getUnresolvedPage(params?: PaginationParams) {
        const { data } =
            await api.get<PageResponse<NotificationResponse>>(
                `${BASE}/unresolved/page`,
                { params }
            );

        return data;
    },

    async getById(id: number) {
        const { data } =
            await api.get<NotificationResponse>(
                `${BASE}/${id}`
            );

        return data;
    },

    async search(filters?: NotificationFilters) {
        const { data } =
            await api.get<PageResponse<NotificationResponse>>(
                `${BASE}/search`,
                { params: filters }
            );

        return data;
    },

    async getStats() {
        const { data } =
            await api.get<NotificationStatsResponse>(
                `${BASE}/stats`
            );

        return data;
    },

    async getUnresolvedCount() {
        const { data } = await api.get<
            number | { count: number }
        >(`${BASE}/count/unresolved`);

        return typeof data === "number"
            ? data
            : data.count;
    },

    async resolve(id: number) {
        await api.patch(`${BASE}/${id}/resolve`);
    },
};