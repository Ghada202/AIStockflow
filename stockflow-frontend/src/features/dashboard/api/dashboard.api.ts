import { api } from "../../../lib/axios";

import type {
    ID,
    DateRangeParams,
} from "../../../types/common.types";

import type {
    DashboardResponse,
    GlobalDashboardResponse,
    EmployeeDashboardResponse,
    DashboardWarehouseSummaryResponse,
    DailyMovementResponse,
    StockStatusResponse,
    CategoryStockResponse,
    TransferStatsResponse,
    FinancialResponse,
} from "../../../types/dashboard.types";

import type {
    WarehouseDashboardResponse,
} from "../../../types/warehouse.types";

import type {
    NotificationStatsResponse,
} from "../../../types/notification.types";

const BASE = "/dashboard";

export const dashboardApi = {
    async getLegacy() {
        const { data } = await api.get<DashboardResponse>(BASE);
        return data;
    },

    async getGlobal(params?: DateRangeParams) {
        const { data } = await api.get<GlobalDashboardResponse>(
            `${BASE}/global`,
            { params }
        );
        return data;
    },

    async getAdmin() {
        const { data } = await api.get<GlobalDashboardResponse>(
            `${BASE}/admin`
        );
        return data;
    },

    async getManager() {
        const { data } = await api.get<GlobalDashboardResponse>(
            `${BASE}/manager`
        );
        return data;
    },

    async getEmployee() {
        const { data } = await api.get<EmployeeDashboardResponse>(
            `${BASE}/employee`
        );
        return data;
    },

    async getWarehouse(id: ID) {
        const { data } = await api.get<WarehouseDashboardResponse>(
            `${BASE}/warehouse/${id}`
        );
        return data;
    },

    async getWarehouses() {
        const { data } = await api.get<DashboardWarehouseSummaryResponse[]>(
            `${BASE}/warehouses`
        );
        return data;
    },

    async getStockStatus() {
        const { data } = await api.get<StockStatusResponse>(
            `${BASE}/stock-status`
        );
        return data;
    },

    async getCategories() {
        const { data } = await api.get<CategoryStockResponse[]>(
            `${BASE}/categories`
        );
        return data;
    },

    async getFinancial() {
        const { data } = await api.get<FinancialResponse>(
            `${BASE}/financial`
        );
        return data;
    },

    async getTransfers() {
        const { data } = await api.get<TransferStatsResponse>(
            `${BASE}/transfers`
        );
        return data;
    },

    async getNotifications() {
        const { data } = await api.get<NotificationStatsResponse>(
            `${BASE}/notifications`
        );
        return data;
    },

    async getMovements(params?: DateRangeParams) {
        const { data } = await api.get<DailyMovementResponse[]>(
            `${BASE}/movements`,
            { params }
        );
        return data;
    },

    async getWarehouseMovements(
        id: ID,
        params?: DateRangeParams
    ) {
        const { data } = await api.get<DailyMovementResponse[]>(
            `${BASE}/warehouse/${id}/movements`,
            { params }
        );
        return data;
    },
};
