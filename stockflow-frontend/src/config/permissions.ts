import type { Role } from "../types";

export const ROLES = {
    ADMIN: "ROLE_ADMIN",
    MANAGER: "ROLE_MANAGER",
    EMPLOYEE: "ROLE_EMPLOYEE",
} as const;

export const PERMISSIONS = {
    DASHBOARD_VIEW: "dashboard:view",
    FINANCIAL_VIEW: "financial:view",
    STOCK_FORECAST_VIEW: "stock-forecast:view",

    WAREHOUSE_VIEW: "warehouse:view",
    WAREHOUSE_CREATE: "warehouse:create",
    WAREHOUSE_UPDATE: "warehouse:update",
    WAREHOUSE_ARCHIVE: "warehouse:archive",
    WAREHOUSE_RESTORE: "warehouse:restore",
    WAREHOUSE_SET_DEFAULT: "warehouse:set-default",

    STOCK_VIEW: "stock:view",
    STOCK_ENTRY: "stock:entry",
    STOCK_EXIT: "stock:exit",
    STOCK_ADJUST: "stock:adjust",
    STOCK_CONFIGURE: "stock:configure",

    PRODUCT_VIEW: "product:view",
    PRODUCT_MANAGE: "product:manage",

    CATEGORY_MANAGE: "category:manage",
    SUPPLIER_MANAGE: "supplier:manage",

    MOVEMENT_VIEW: "movement:view",

    TRANSFER_VIEW: "transfer:view",
    TRANSFER_CREATE: "transfer:create",
    TRANSFER_COMPLETE: "transfer:complete",
    TRANSFER_CANCEL: "transfer:cancel",

    NOTIFICATION_VIEW: "notification:view",
    NOTIFICATION_RESOLVE: "notification:resolve",

    USER_MANAGE: "user:manage",

    // Commercial V6
    COMMERCIAL_DASHBOARD_VIEW: "commercial-dashboard:view",
    COMMERCIAL_REPORT_VIEW: "commercial-report:view",
    COMMERCIAL_REPORT_EXPORT: "commercial-report:export",
    CUSTOMER_MANAGE: "customer:manage",
    CUSTOMER_SUMMARY_VIEW: "customer:summary-view",
    PURCHASE_ORDER_VIEW: "purchase-order:view",
    PURCHASE_ORDER_MANAGE: "purchase-order:manage",
    PURCHASE_RECEIPT_VIEW: "purchase-receipt:view",
    PURCHASE_RECEIPT_CREATE: "purchase-receipt:create",
    SALES_ORDER_VIEW: "sales-order:view",
    SALES_ORDER_CREATE: "sales-order:create",
    SALES_ORDER_MANAGE: "sales-order:manage",
    INVOICE_VIEW: "invoice:view",
    INVOICE_PDF: "invoice:pdf",
    INVOICE_PAYMENT_VIEW: "invoice-payment:view",
    INVOICE_PAYMENT_CREATE: "invoice-payment:create",
    PURCHASE_PAYMENT_VIEW: "purchase-payment:view",
    PURCHASE_PAYMENT_CREATE: "purchase-payment:create",
    COMPANY_SETTINGS_VIEW: "company-settings:view",
    COMPANY_SETTINGS_UPDATE: "company-settings:update",

    PROFILE_VIEW: "profile:view",
    PROFILE_UPDATE: "profile:update",
} as const;

export type Permission =
    typeof PERMISSIONS[keyof typeof PERMISSIONS];

const EMPLOYEE_PERMISSIONS: Permission[] = [
    PERMISSIONS.DASHBOARD_VIEW,
    PERMISSIONS.WAREHOUSE_VIEW,
    PERMISSIONS.STOCK_VIEW,
    PERMISSIONS.STOCK_FORECAST_VIEW,
    PERMISSIONS.STOCK_ENTRY,
    PERMISSIONS.STOCK_EXIT,
    PERMISSIONS.PRODUCT_VIEW,
    PERMISSIONS.MOVEMENT_VIEW,
    PERMISSIONS.PROFILE_VIEW,
    PERMISSIONS.PROFILE_UPDATE,

    // Commercial V6: safe summaries and operational actions
    PERMISSIONS.COMMERCIAL_DASHBOARD_VIEW,
    PERMISSIONS.COMMERCIAL_REPORT_VIEW,
    PERMISSIONS.COMMERCIAL_REPORT_EXPORT,
    PERMISSIONS.CUSTOMER_SUMMARY_VIEW,
    PERMISSIONS.PURCHASE_ORDER_VIEW,
    PERMISSIONS.PURCHASE_RECEIPT_VIEW,
    PERMISSIONS.PURCHASE_RECEIPT_CREATE,
    PERMISSIONS.SALES_ORDER_VIEW,
    PERMISSIONS.SALES_ORDER_CREATE,
    PERMISSIONS.INVOICE_VIEW,
    PERMISSIONS.INVOICE_PDF,
    PERMISSIONS.INVOICE_PAYMENT_VIEW,
    PERMISSIONS.INVOICE_PAYMENT_CREATE,
];

const MANAGER_PERMISSIONS: Permission[] = [
    ...EMPLOYEE_PERMISSIONS,

    PERMISSIONS.FINANCIAL_VIEW,

    PERMISSIONS.STOCK_ADJUST,
    PERMISSIONS.STOCK_CONFIGURE,

    PERMISSIONS.PRODUCT_MANAGE,
    PERMISSIONS.CATEGORY_MANAGE,
    PERMISSIONS.SUPPLIER_MANAGE,

    PERMISSIONS.TRANSFER_VIEW,
    PERMISSIONS.TRANSFER_CREATE,
    PERMISSIONS.TRANSFER_COMPLETE,
    PERMISSIONS.TRANSFER_CANCEL,

    PERMISSIONS.NOTIFICATION_VIEW,
    PERMISSIONS.NOTIFICATION_RESOLVE,

    // Commercial V6: detailed data and management actions
    PERMISSIONS.CUSTOMER_MANAGE,
    PERMISSIONS.PURCHASE_ORDER_MANAGE,
    PERMISSIONS.SALES_ORDER_MANAGE,
    PERMISSIONS.PURCHASE_PAYMENT_VIEW,
    PERMISSIONS.PURCHASE_PAYMENT_CREATE,
    PERMISSIONS.COMPANY_SETTINGS_VIEW,
];

export const ROLE_PERMISSIONS: Record<
    Role,
    readonly Permission[]
> = {
    ROLE_ADMIN: Object.values(PERMISSIONS),
    ROLE_MANAGER: MANAGER_PERMISSIONS,
    ROLE_EMPLOYEE: EMPLOYEE_PERMISSIONS,
};

export function hasPermission(
    role: Role | null | undefined,
    permission: Permission
): boolean {
    if (!role) return false;

    return ROLE_PERMISSIONS[role]?.includes(permission)
        ?? false;
}

export function hasAnyPermission(
    role: Role | null | undefined,
    permissions: Permission[]
): boolean {
    return permissions.some(
        permission => hasPermission(role, permission)
    );
}

export function hasAllPermissions(
    role: Role | null | undefined,
    permissions: Permission[]
): boolean {
    if (!role) return false;

    return permissions.every(
        permission => hasPermission(role, permission)
    );
}

export function getDashboardPath(role: Role): string {
    switch (role) {
        case ROLES.ADMIN:
            return "/admin/dashboard";

        case ROLES.MANAGER:
            return "/manager/dashboard";

        case ROLES.EMPLOYEE:
            return "/employee/dashboard";

        default:
            return "/403";
    }
}
