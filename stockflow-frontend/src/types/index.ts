// StockFlow V5 DTO exports

export * from "./common.types";
export * from "./auth.types";
export * from "./category.types";
export * from "./dashboard.types";
export * from "./movement.types";
export * from "./notification.types";
export * from "./product.types";
export * from "./supplier.types";
export * from "./transfer.types";
export * from "./user.types";
export * from "./warehouse.types";
export * from "./warehouseStock.types";
// ==========================================
// V4 BACKWARD COMPATIBILITY
// ==========================================

export type Role =
    | "ROLE_ADMIN"
    | "ROLE_MANAGER"
    | "ROLE_EMPLOYEE";

export interface User {
    id: number;
    fullName: string;
    email: string;
    role: Role;
    active: boolean;
}

export type RecordRow = Record<string, unknown> & {
    id: number;
};
