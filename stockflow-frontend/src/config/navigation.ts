import {
    LayoutDashboard,
    TrendingUp,
    Warehouse,
    Boxes,
    Package,
    Tags,
    Truck,
    ArrowDownUp,
    ArrowLeftRight,
    Bell,
    Users,
    UserCircle,
    ScanBarcode,
    ClipboardList,
    PackageCheck,
    ShoppingCart,
    Receipt,
    CreditCard,
    Settings,
    type LucideIcon,
} from "lucide-react";

import type { Role } from "../types";

import {
    ROLES,
    PERMISSIONS,
    hasPermission,
    getDashboardPath,
    type Permission,
} from "./permissions";

// ==========================================
// NAVIGATION INTERFACES
// ==========================================

export interface NavigationItem {
    id: string;
    label: string;
    path: string;
    icon: LucideIcon;
    permission: Permission;
    available?: boolean;
    roles?: readonly Role[];
}

export interface NavigationGroup {
    id: string;
    label: string;
    items: NavigationItem[];
}

// ==========================================
// NAVIGATION GROUPS
// ==========================================

const NAVIGATION_GROUPS: NavigationGroup[] = [
    {
        id: "inventory",
        label: "Inventory",
        items: [
            {
                id: "warehouses",
                label: "Warehouses",
                path: "/warehouses",
                icon: Warehouse,
                permission: PERMISSIONS.WAREHOUSE_VIEW,
                available: true,
                roles: [ROLES.ADMIN, ROLES.MANAGER],
            },
            {
                id: "warehouse-stocks",
                label: "Warehouse stock",
                path: "/warehouse-stocks",
                icon: Boxes,
                permission: PERMISSIONS.STOCK_VIEW,
                available: true,
            },
            {
                id: "stock-forecasts",
                label: "Stock forecasts",
                path: "/stock-forecasts",
                icon: TrendingUp,
                permission: PERMISSIONS.STOCK_FORECAST_VIEW,
            },
            {
                id: "products",
                label: "Products",
                path: "/products",
                icon: Package,
                permission: PERMISSIONS.PRODUCT_VIEW,
            },
            {
                id: "categories",
                label: "Categories",
                path: "/categories",
                icon: Tags,
                permission: PERMISSIONS.CATEGORY_MANAGE,
            },
            {
                id: "suppliers",
                label: "Suppliers",
                path: "/suppliers",
                icon: Truck,
                permission: PERMISSIONS.SUPPLIER_MANAGE,
            },
        ],
    },
    {
        id: "operations",
        label: "Operations",
        items: [
            {
                id: "movements",
                label: "Stock movements",
                path: "/movements",
                icon: ArrowDownUp,
                permission: PERMISSIONS.MOVEMENT_VIEW,
            },
            {
                id: "transfers",
                label: "Stock transfers",
                path: "/transfers",
                icon: ArrowLeftRight,
                permission: PERMISSIONS.TRANSFER_VIEW,
                available: true,
                roles: [ROLES.ADMIN, ROLES.MANAGER],
            },
            {
                id: "notifications",
                label: "Notifications",
                path: "/notifications",
                icon: Bell,
                permission: PERMISSIONS.NOTIFICATION_VIEW,
            },
            {
                id: "scanner",
                label: "Barcode scanner",
                path: "/scanner",
                icon: ScanBarcode,
                permission: PERMISSIONS.STOCK_VIEW,
                available: true,
            },
        ],
    },
    {
        id: "commercial",
        label: "Commercial",
        items: [
            {
                id: "commercial-dashboard",
                label: "Commercial dashboard",
                path: "/commercial/dashboard",
                icon: LayoutDashboard,
                permission: PERMISSIONS.COMMERCIAL_DASHBOARD_VIEW,
            },
            {
                id: "commercial-reports",
                label: "Commercial reports",
                path: "/commercial/reports",
                icon: ClipboardList,
                permission: PERMISSIONS.COMMERCIAL_REPORT_VIEW,
            },
            {
                id: "customers",
                label: "Customers",
                path: "/customers",
                icon: Users,
                permission: PERMISSIONS.CUSTOMER_MANAGE,
            },
            {
                id: "purchase-orders",
                label: "Purchase orders",
                path: "/purchase-orders",
                icon: ClipboardList,
                permission: PERMISSIONS.PURCHASE_ORDER_VIEW,
            },
            {
                id: "purchase-receipts",
                label: "Purchase receipts",
                path: "/purchase-receipts",
                icon: PackageCheck,
                permission: PERMISSIONS.PURCHASE_RECEIPT_VIEW,
            },
            {
                id: "sales-orders",
                label: "Sales orders",
                path: "/sales-orders",
                icon: ShoppingCart,
                permission: PERMISSIONS.SALES_ORDER_VIEW,
            },
            {
                id: "invoices",
                label: "Invoices",
                path: "/invoices",
                icon: Receipt,
                permission: PERMISSIONS.INVOICE_VIEW,
            },
            {
                id: "payments",
                label: "Payments",
                path: "/payments",
                icon: CreditCard,
                permission: PERMISSIONS.INVOICE_PAYMENT_VIEW,
            },
        ],
    },
    {
        id: "administration",
        label: "Administration",
        items: [
            {
                id: "users",
                label: "Users",
                path: "/users",
                icon: Users,
                permission: PERMISSIONS.USER_MANAGE,
            },
            {
                id: "company-settings",
                label: "Company settings",
                path: "/settings/company",
                icon: Settings,
                permission: PERMISSIONS.COMPANY_SETTINGS_VIEW,
            },
            {
                id: "profile",
                label: "My profile",
                path: "/profile",
                icon: UserCircle,
                permission: PERMISSIONS.PROFILE_VIEW,
            },
        ],
    },
];

// ==========================================
// ROLE-BASED NAVIGATION
// ==========================================

export function getNavigationGroups(
    role?: Role
): NavigationGroup[] {
    if (!role) return [];

    const groups: NavigationGroup[] = [
        {
            id: "overview",
            label: "Overview",
            items: [
                {
                    id: "dashboard",
                    label: "Dashboard",
                    path: getDashboardPath(role),
                    icon: LayoutDashboard,
                    permission: PERMISSIONS.DASHBOARD_VIEW,
                },
            ],
        },
        ...NAVIGATION_GROUPS,
    ];

    return groups
        .map((group) => ({
            ...group,
            items: group.items.filter(
                (item) =>
                    item.available !== false &&
                    hasPermission(role, item.permission) &&
                    (!item.roles || item.roles.includes(role))
            ),
        }))
        .filter((group) => group.items.length > 0);
}

// ==========================================
// SIDEBAR COMPATIBILITY
// ==========================================

export function getNavigationItems(
    role?: Role
): NavigationItem[] {
    return getNavigationGroups(role)
        .flatMap((group) => group.items);
}
