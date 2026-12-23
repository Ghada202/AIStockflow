import {
    Warehouse,
    Package,
    Boxes,
    Wallet,
    Users,
    UserCheck,
    Bell,
    ArrowDownToLine,
    ArrowUpFromLine,
    AlertTriangle,
    ArrowLeftRight,
    PackageX,
} from "lucide-react";

import { useAuth } from "../../../context/Auth";
import { useWarehouse } from "../../../context/WarehouseContext";

import { useGlobalDashboard } from "../hooks/useDashboard";

import DashboardHeader from "./DashboardHeader";
import DashboardKpi from "./DashboardKpi";
import DashboardState from "./DashboardState";
import MovementChart from "./MovementChart";
import StockStatusChart from "./StockStatusChart";
import TransferChart from "./TransferChart";
import WarehousePerformance from "./WarehousePerformance";
import WarehouseDashboard from "./WarehouseDashboard";
import RecentNotifications from "./RecentNotifications";
import DashboardQuickActions from "./DashboardQuickActions";

// ============================================
// MANAGEMENT DASHBOARD
// ============================================

export default function ManagementDashboard() {
    const { user } = useAuth();

    const {
        selectedWarehouseId,
        isGlobalView,
        loading,
        isError,
        refreshWarehouses,
    } = useWarehouse();

    // Warehouse loading state
    if (loading) {
        return <DashboardState loading />;
    }

    // Warehouse error state
    if (isError) {
        return (
            <DashboardState
                error
                message="Unable to retrieve warehouses."
                onRetry={() => {
                    void refreshWarehouses();
                }}
            />
        );
    }

    // Selected warehouse dashboard
    if (
        !isGlobalView &&
        selectedWarehouseId !== null
    ) {
        return (
            <WarehouseDashboard
                warehouseId={selectedWarehouseId}
            />
        );
    }

    // Global dashboard
    return (
        <GlobalManagementDashboard
            isAdmin={user?.role === "ROLE_ADMIN"}
        />
    );
}

// ============================================
// GLOBAL MANAGEMENT DASHBOARD
// ============================================

interface GlobalManagementDashboardProps {
    isAdmin: boolean;
}

function GlobalManagementDashboard({
                                       isAdmin,
                                   }: GlobalManagementDashboardProps) {
    const { user } = useAuth();

    const query = useGlobalDashboard(user?.role);

    // Loading state
    if (query.isPending) {
        return <DashboardState loading />;
    }

    // Error or unavailable data
    if (!query.data) {
        return (
            <DashboardState
                error={query.isError}
                message="Unable to retrieve dashboard data."
                onRetry={() => {
                    void query.refetch();
                }}
            />
        );
    }

    const data = query.data;

    return (
        <div className="dv5-dashboard">

            {/* ========================================
                DASHBOARD HEADER
            ======================================== */}

            <DashboardHeader
                title={
                    isAdmin
                        ? "Administrator Dashboard"
                        : "Manager Dashboard"
                }
                description={
                    isAdmin
                        ? "Monitor your entire inventory workspace."
                        : "Monitor inventory and warehouse operations."
                }
                generatedAt={data.generatedAt}
                refreshing={query.isFetching}
                onRefresh={() => {
                    void query.refetch();
                }}
            />

            {/* Refresh error */}

            {query.isError && (
                <p role="alert">
                    Refresh failed. Showing the last
                    available data.
                </p>
            )}

            {/* ========================================
                KEY PERFORMANCE INDICATORS
            ======================================== */}

            <div className="dv5-kpi-grid">

                {/* Active warehouses */}

                <DashboardKpi
                    title="Active warehouses"
                    value={data.activeWarehouses}
                    icon={Warehouse}
                    tone="blue"
                    description={
                        `${data.totalWarehouses} total warehouses`
                    }
                />

                {/* Total products */}

                <DashboardKpi
                    title="Total products"
                    value={data.totalProducts}
                    icon={Package}
                    tone="purple"
                    description="Products in your catalog"
                />

                {/* Stock units */}

                <DashboardKpi
                    title="Stock units"
                    value={data.totalUnits}
                    icon={Boxes}
                    tone="cyan"
                    description="Units across all warehouses"
                />

                {/* Financial valuation */}

                <DashboardKpi
                    title="Stock valuation"
                    value={data.totalStockValue}
                    icon={Wallet}
                    currency
                    tone="green"
                    description="Total inventory value"
                />

                {/* Today's stock entries */}

                <DashboardKpi
                    title="Today's entries"
                    value={data.todayEntries}
                    icon={ArrowDownToLine}
                    tone="green"
                />

                {/* Today's stock exits */}

                <DashboardKpi
                    title="Today's exits"
                    value={data.todayExits}
                    icon={ArrowUpFromLine}
                    tone="blue"
                />

                {/* Low stock alerts */}

                <DashboardKpi
                    title="Low stock alerts"
                    value={data.localLowStockAlerts}
                    icon={AlertTriangle}
                    tone="orange"
                    description="Warehouse low-stock alerts"
                />

                {/* Out-of-stock alerts */}

                <DashboardKpi
                    title="Out of stock alerts"
                    value={data.localOutOfStockAlerts}
                    icon={PackageX}
                    tone="red"
                    description="Warehouse out-of-stock alerts"
                />

                {/* Pending transfers */}

                <DashboardKpi
                    title="Pending transfers"
                    value={
                        data.transferStats.pendingTransfers
                    }
                    icon={ArrowLeftRight}
                    tone="purple"
                    description="Transfers awaiting processing"
                />

                {/* Unresolved notifications */}

                <DashboardKpi
                    title="Unresolved notifications"
                    value={data.unresolvedNotifications}
                    icon={Bell}
                    tone="orange"
                    description="Alerts requiring attention"
                />

                {/* ====================================
                    ADMINISTRATOR-ONLY STATISTICS
                ==================================== */}

                {isAdmin && (
                    <>
                        <DashboardKpi
                            title="Total users"
                            value={data.totalUsers}
                            icon={Users}
                            tone="blue"
                            description="Registered accounts"
                        />

                        <DashboardKpi
                            title="Active users"
                            value={data.activeUsers}
                            icon={UserCheck}
                            tone="green"
                            description="Enabled accounts"
                        />
                    </>
                )}

            </div>

            {/* ========================================
                QUICK ACTIONS
            ======================================== */}

            <DashboardQuickActions />

            {/* ========================================
                STOCK ANALYTICS
            ======================================== */}

            <div className="dv5-chart-grid">

                <MovementChart
                    data={data.dailyMovements}
                />

                <StockStatusChart
                    healthy={
                        data.stockStatus.healthyProducts
                    }
                    low={
                        data.stockStatus.lowStockProducts
                    }
                    out={
                        data.stockStatus.outOfStockProducts
                    }
                />

            </div>

            {/* ========================================
                TRANSFER STATISTICS
            ======================================== */}

            <TransferChart
                data={data.transferStats}
            />

            {/* ========================================
                WAREHOUSE PERFORMANCE
            ======================================== */}

            <WarehousePerformance
                data={data.warehouses}
                showFinancial
            />

            {/* ========================================
                RECENT NOTIFICATIONS
            ======================================== */}

            <RecentNotifications />

        </div>
    );
}