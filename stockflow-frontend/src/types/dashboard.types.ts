import type {
    ID,
    ISODate,
    ISODateTime,
    Nullable,
} from "./common.types";

export interface DashboardResponse {
    totalProducts: number;
    totalCategories: number;
    totalSuppliers: number;
    totalUnits: number;
    totalStockValue: number;
    availableProducts: number;
    lowStockProducts: number;
    outOfStockProducts: number;
    totalMovements: number;
    todayEntries: number;
    todayExits: number;
    unresolvedNotifications: number;
}

export interface StockStatusResponse {
    availableProducts: number;
    healthyProducts: number;
    lowStockProducts: number;
    outOfStockProducts: number;
}

export interface DailyMovementResponse {
    date: ISODate;
    entries: number;
    exits: number;
    adjustments: number;
    transferredUnits: number;
}

export interface CategoryStockResponse {
    categoryId: ID;
    categoryName: string;
    totalProducts: number;
    totalUnits: number;
    totalStockValue: number;
}

export interface TransferStatsResponse {
    totalTransfers: number;
    pendingTransfers: number;
    completedTransfers: number;
    cancelledTransfers: number;
    todayCompletedTransfers: number;
}

export interface DashboardWarehouseSummaryResponse {
    warehouseId: ID;
    warehouseCode: string;
    warehouseName: string;
    city: Nullable<string>;
    defaultWarehouse: boolean;
    totalProducts: number;
    totalUnits: number;
    totalStockValue: number;
    healthyProducts: number;
    lowStockProducts: number;
    outOfStockProducts: number;
    pendingTransfers: number;
}

export interface WarehouseStockSummary {
    warehouseId: ID;
    warehouseCode: string;
    warehouseName: string;
    totalProducts: number;
    totalUnits: number;
    lowStockProducts: number;
    outOfStockProducts: number;
}

export interface EmployeeDashboardResponse {
    activeWarehouses: number;
    totalProducts: number;
    totalUnits: number;
    availableProducts: number;
    healthyProducts: number;
    lowStockProducts: number;
    outOfStockProducts: number;
    todayEntries: number;
    todayExits: number;
    warehouses: WarehouseStockSummary[];
    dailyMovements: DailyMovementResponse[];
    generatedAt: ISODateTime;
}

export interface GlobalDashboardResponse {
    totalWarehouses: number;
    activeWarehouses: number;
    archivedWarehouses: number;
    totalProducts: number;
    totalCategories: number;
    totalSuppliers: number;
    totalUnits: number;
    totalStockValue: number;
    totalUsers: Nullable<number>;
    activeUsers: Nullable<number>;
    totalMovements: number;
    todayEntries: number;
    todayExits: number;
    unresolvedNotifications: number;
    localLowStockAlerts: number;
    localOutOfStockAlerts: number;
    stockStatus: StockStatusResponse;
    transferStats: TransferStatsResponse;
    warehouses: DashboardWarehouseSummaryResponse[];
    categoryStocks: CategoryStockResponse[];
    dailyMovements: DailyMovementResponse[];
    generatedAt: ISODateTime;
}

export interface FinancialResponse {
    totalStockValue: number;
    totalUnits: number;
}
