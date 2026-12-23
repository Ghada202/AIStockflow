import {
    Package,
    Boxes,
    Wallet,
    AlertTriangle,
    PackageX,
    ArrowLeftRight,
} from "lucide-react";

import { useAuth } from "../../../context/Auth";

import {
    useGlobalDashboard,
    useDashboardMovements,
} from "../hooks/useDashboard";

import DashboardHeader from "./DashboardHeader";
import DashboardKpi from "./DashboardKpi";
import DashboardState from "./DashboardState";
import MovementChart from "./MovementChart";
import StockStatusChart from "./StockStatusChart";
import WarehousePerformance from "./WarehousePerformance";
import DashboardQuickActions from "./DashboardQuickActions";
import RecentNotifications from "./RecentNotifications";

// ============================================
// WAREHOUSE DASHBOARD PROPS
// ============================================

interface WarehouseDashboardProps {
    warehouseId: number;
}

// ============================================
// WAREHOUSE DASHBOARD
// ============================================

export default function WarehouseDashboard({
                                               warehouseId,
                                           }: WarehouseDashboardProps) {
    const { user } = useAuth();

    const isManagement =
        user?.role === "ROLE_ADMIN" ||
        user?.role === "ROLE_MANAGER";

    const validWarehouseId =
        Number.isSafeInteger(warehouseId) &&
        warehouseId > 0;

    // ========================================
    // DASHBOARD QUERIES
    // ========================================

    const dashboard = useGlobalDashboard(user?.role);

    const movements = useDashboardMovements(
        warehouseId,
        undefined,
        isManagement && validWarehouseId
    );

    // ========================================
    // REFRESH DASHBOARD
    // ========================================

    const refresh = () => {
        if (!isManagement || !validWarehouseId) {
            return;
        }

        void dashboard.refetch();
        void movements.refetch();
    };

    // ========================================
    // ACCESS VALIDATION
    // ========================================

    if (!isManagement) {
        return (
            <DashboardState
                error
                message="You do not have permission to access this dashboard."
            />
        );
    }

    if (!validWarehouseId) {
        return (
            <DashboardState
                error
                message="Invalid warehouse identifier."
            />
        );
    }

    // ========================================
    // LOADING STATE
    // ========================================

    if (dashboard.isPending) {
        return <DashboardState loading />;
    }

    // ========================================
    // ERROR STATE
    // ========================================

    if (!dashboard.data) {
        return (
            <DashboardState
                error={dashboard.isError}
                message="Unable to retrieve warehouse statistics."
                onRetry={refresh}
            />
        );
    }

    // ========================================
    // SELECTED WAREHOUSE
    // ========================================

    const warehouse = dashboard.data.warehouses.find(
        (item) => item.warehouseId === warehouseId
    );

    if (!warehouse) {
        return (
            <DashboardState
                message="No statistics are available for this warehouse."
                onRetry={refresh}
            />
        );
    }

    // ========================================
    // DASHBOARD INTERFACE
    // ========================================

    return (
        <div className="dv5-dashboard">

            {/* ========================================
                DASHBOARD HEADER
            ======================================== */}

            <DashboardHeader
                title={warehouse.warehouseName}
                description={
                    `Warehouse dashboard — ${warehouse.warehouseCode}`
                }
                generatedAt={dashboard.data.generatedAt}
                refreshing={
                    dashboard.isFetching ||
                    movements.isFetching
                }
                onRefresh={refresh}
            />

            {/* ========================================
                REFRESH WARNING
            ======================================== */}

            {dashboard.isError && (
                <p role="alert">
                    Refresh failed. Showing the last
                    available warehouse statistics.
                </p>
            )}

            {/* ========================================
                WAREHOUSE KPIs
            ======================================== */}

            <div className="dv5-kpi-grid">

                <DashboardKpi
                    title="Total products"
                    value={warehouse.totalProducts}
                    icon={Package}
                    tone="blue"
                    description="Products in this warehouse"
                />

                <DashboardKpi
                    title="Stock units"
                    value={warehouse.totalUnits}
                    icon={Boxes}
                    tone="cyan"
                    description="Total local inventory units"
                />

                <DashboardKpi
                    title="Stock valuation"
                    value={warehouse.totalStockValue}
                    icon={Wallet}
                    currency
                    tone="green"
                    description="Local inventory value"
                />

                <DashboardKpi
                    title="Low stock"
                    value={warehouse.lowStockProducts}
                    icon={AlertTriangle}
                    tone="orange"
                    description="Products requiring replenishment"
                />

                <DashboardKpi
                    title="Out of stock"
                    value={warehouse.outOfStockProducts}
                    icon={PackageX}
                    tone="red"
                    description="Products with zero stock"
                />

                <DashboardKpi
                    title="Pending transfers"
                    value={warehouse.pendingTransfers}
                    icon={ArrowLeftRight}
                    tone="purple"
                    description="Transfers awaiting processing"
                />

            </div>

            {/* ========================================
                QUICK ACTIONS
            ======================================== */}

            <DashboardQuickActions />

            {/* ========================================
                WAREHOUSE ANALYTICS
            ======================================== */}

            <div className="dv5-chart-grid">

                {/* Stock movement chart */}

                {movements.isPending ? (
                    <DashboardState loading />
                ) : movements.isError && !movements.data ? (
                    <DashboardState
                        error
                        message="Unable to retrieve warehouse movements."
                        onRetry={() => {
                            void movements.refetch();
                        }}
                    />
                ) : (
                    <div>
                        {movements.isError && (
                            <p role="alert">
                                Movement refresh failed.
                                Showing the last available data.
                            </p>
                        )}

                        <MovementChart
                            data={movements.data ?? []}
                        />
                    </div>
                )}

                {/* Stock status chart */}

                <StockStatusChart
                    healthy={warehouse.healthyProducts}
                    low={warehouse.lowStockProducts}
                    out={warehouse.outOfStockProducts}
                />

            </div>

            {/* ========================================
                WAREHOUSE PERFORMANCE
            ======================================== */}

            <WarehousePerformance
                data={[warehouse]}
                showFinancial
            />

            {/* ========================================
                RECENT NOTIFICATIONS
            ======================================== */}

            <RecentNotifications />

        </div>
    );
}