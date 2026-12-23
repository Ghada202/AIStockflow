import { api } from "../../../lib/axios";

import type {
    ID,
    WarehouseRequest,
    WarehouseResponse,
    WarehouseSummaryResponse,
    WarehouseDashboardResponse,
} from "../../../types";

export const warehousesApi = {
    async getAll() {
        const { data } =
            await api.get<WarehouseResponse[]>("/warehouses");

        return data;
    },

    async getActive() {
        const { data } =
            await api.get<WarehouseResponse[]>("/warehouses/active");

        return data;
    },

    async getArchived() {
        const { data } =
            await api.get<WarehouseResponse[]>("/warehouses/archived");

        return data;
    },

    async getSummaries() {
        const { data } =
            await api.get<WarehouseSummaryResponse[]>(
                "/warehouses/active/summary"
            );

        return data;
    },

    async getDefaultSummary() {
        const { data } =
            await api.get<WarehouseSummaryResponse>(
                "/warehouses/default/summary"
            );

        return data;
    },

    async getById(id: ID) {
        const { data } =
            await api.get<WarehouseResponse>(`/warehouses/${id}`);

        return data;
    },

    async search(keyword: string) {
        const { data } =
            await api.get<WarehouseResponse[]>("/warehouses/search", {
                params: { keyword },
            });

        return data;
    },

    async create(request: WarehouseRequest) {
        const { data } =
            await api.post<WarehouseResponse>("/warehouses", request);

        return data;
    },

    async update(id: ID, request: WarehouseRequest) {
        const { data } =
            await api.put<WarehouseResponse>(
                `/warehouses/${id}`,
                request
            );

        return data;
    },

    async archive(id: ID): Promise<void> {
        await api.patch(`/warehouses/${id}/archive`);
    },

    async restore(id: ID): Promise<void> {
        await api.patch(`/warehouses/${id}/restore`);
    },

    async setDefault(id: ID) {
        const { data } =
            await api.patch<WarehouseResponse>(
                `/warehouses/${id}/default`
            );

        return data;
    },

    async getDashboard(id: ID) {
        const { data } =
            await api.get<WarehouseDashboardResponse>(
                `/warehouses/${id}/dashboard`
            );

        return data;
    },
};