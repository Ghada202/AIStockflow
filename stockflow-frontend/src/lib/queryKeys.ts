import type {
    ID,
    PaginationParams,
    NotificationFilters,
    DateRangeParams,
    Role,
} from "../types";

export const queryKeys = {
    auth: {
        me: ["auth", "me"] as const,
    },

    users: {
        all: ["users"] as const,
        detail: (id: ID) => ["users", id] as const,
    },

    products: {
        all: ["products"] as const,
        active: ["products", "active"] as const,
        detail: (id: ID) => ["products", id] as const,
    },

    categories: {
        all: ["categories"] as const,
    },

    suppliers: {
        all: ["suppliers"] as const,
    },

    warehouses: {
        all: ["warehouses"] as const,

        active: ["warehouses", "active"] as const,

        archived: ["warehouses", "archived"] as const,

        summaries: ["warehouses", "summaries"] as const,

        default: ["warehouses", "default"] as const,

        detail: (id: ID) =>
            ["warehouses", id] as const,
    },

    warehouseStocks: {
        all: ["warehouse-stocks"] as const,

        byWarehouse: (warehouseId: ID, role: Role) =>
            ["warehouse-stocks", warehouseId, role] as const,

        byProduct: (productId: ID, role: Role) =>
            ["warehouse-stocks", "product", productId, role] as const,

        lowStock: (warehouseId?: ID) =>
            ["warehouse-stocks", "low-stock", warehouseId] as const,

        outOfStock: (warehouseId?: ID) =>
            ["warehouse-stocks", "out-of-stock", warehouseId] as const,
    },

    transfers: {
        all: ["transfers"] as const,

        list: (params: PaginationParams) =>
            ["transfers", "list", params] as const,

        detail: (id: ID) =>
            ["transfers", "detail", id] as const,
    },

    notifications: {
        all: ["notifications"] as const,

        list: (filters: NotificationFilters) =>
            ["notifications", "list", filters] as const,

        stats: ["notifications", "stats"] as const,

        unresolvedCount:
            ["notifications", "unresolved-count"] as const,
    },

    movements: {
        all: ["movements"] as const,

        byProduct: (productId: ID) =>
            ["movements", "product", productId] as const,
    },

    dashboard: {
        all: ["dashboard"] as const,

        global: (role: Role, params?: DateRangeParams) =>
            ["dashboard", "global", role, params] as const,

        employee: ["dashboard", "employee"] as const,

        warehouse: (id: ID) =>
            ["dashboard", "warehouse", id] as const,

        stockStatus: ["dashboard", "stock-status"] as const,

        movements: (params?: DateRangeParams) =>
            ["dashboard", "movements", params] as const,
    },
};