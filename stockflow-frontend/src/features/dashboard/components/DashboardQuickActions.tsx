
import { Link } from "react-router-dom";

import {
    Boxes,
    Package,
    Warehouse,
    PlusCircle,
    ArrowLeftRight,
    History,
    Bell,
    Users,
    type LucideIcon,
} from "lucide-react";
import { ScanBarcode } from "lucide-react";
import { useAuth } from "../../../context/Auth";

import {
    PERMISSIONS,
    ROLES,
    type Permission,
} from "../../../config/permissions";

// ==========================================
// QUICK ACTION INTERFACE
// ==========================================

interface QuickAction {
    label: string;
    description: string;
    path: string;
    icon: LucideIcon;
    permission: Permission;
    tone: string;
    managementOnly?: boolean;
    adminOnly?: boolean;
}

// ==========================================
// AVAILABLE ACTIONS
// ==========================================

const ACTIONS: QuickAction[] = [
    {
        label: "Create warehouse",
        description: "Add a new storage location",
        path: "/warehouses/new",
        icon: PlusCircle,
        permission: PERMISSIONS.WAREHOUSE_CREATE,
        tone: "green",
        adminOnly: true,
    },
    {
        label: "Warehouses",
        description: "View and manage storage locations",
        path: "/warehouses",
        icon: Warehouse,
        permission: PERMISSIONS.WAREHOUSE_VIEW,
        tone: "cyan",
        managementOnly: true,
    },
    {
        label: "Manage inventory",
        description: "Stock entries and exits",
        path: "/warehouse-stocks",
        icon: Boxes,
        permission: PERMISSIONS.STOCK_VIEW,
        tone: "blue",
    },
    {
        label: "Scan barcode",
        description:"Scanner barcode",
        path: "/scanner",
        icon: ScanBarcode,
        permission: PERMISSIONS.STOCK_VIEW,
        tone: "cyan",
    },
    {
        label: "Products",
        description: "Browse product catalog",
        path: "/products",
        icon: Package,
        permission: PERMISSIONS.PRODUCT_VIEW,
        tone: "purple",
    },
    {
        label: "New transfer",
        description: "Transfer stock between warehouses",
        path: "/transfers/new",
        icon: ArrowLeftRight,
        permission: PERMISSIONS.TRANSFER_CREATE,
        tone: "green",
        managementOnly: true,
    },
    {
        label: "Stock movements",
        description: "View inventory history",
        path: "/movements",
        icon: History,
        permission: PERMISSIONS.MOVEMENT_VIEW,
        tone: "blue",
    },
    {
        label: "Notifications",
        description: "Review stock and transfer alerts",
        path: "/notifications",
        icon: Bell,
        permission: PERMISSIONS.NOTIFICATION_VIEW,
        tone: "orange",
    },
    {
        label: "User management",
        description: "Manage users and permissions",
        path: "/users",
        icon: Users,
        permission: PERMISSIONS.USER_MANAGE,
        tone: "purple",
        adminOnly: true,
    },

];

// ==========================================
// DASHBOARD QUICK ACTIONS
// ==========================================

export default function DashboardQuickActions() {
    const { user, can } = useAuth();

    const isAdmin =
        user?.role === ROLES.ADMIN;

    const isManagement =
        isAdmin ||
        user?.role === ROLES.MANAGER;

    // Filter actions according to permissions
    // and role restrictions.

    const actions = ACTIONS.filter(
        (action) =>
            can(action.permission) &&
            (!action.managementOnly || isManagement) &&
            (!action.adminOnly || isAdmin)
    );

    if (!user || actions.length === 0) {
        return null;
    }

    return (
        <section className="dv5-upgrade-panel">

            <div className="dv5-section-heading">
                <div>
                    <h2>Quick actions</h2>
                    <p>Access your daily operations</p>
                </div>
            </div>

            <div className="dv5-quick-grid">

                {actions.map((action) => {
                    const Icon = action.icon;

                    return (
                        <Link
                            key={action.path}
                            to={action.path}
                            className="dv5-quick-action"
                        >
                            <div
                                className={
                                    `dv5-quick-icon dv5-tone-${action.tone}`
                                }
                            >
                                <Icon size={23} />
                            </div>

                            <div>
                                <strong>
                                    {action.label}
                                </strong>

                                <p>
                                    {action.description}
                                </p>
                            </div>
                        </Link>
                    );
                })}

            </div>

        </section>
    );
}
