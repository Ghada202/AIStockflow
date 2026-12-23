import {
    Warehouse,
    Package,
    Boxes,
    ArrowDownToLine,
    ArrowUpFromLine,
    AlertTriangle,
    PackageX,
    CheckCircle,
} from "lucide-react";

import { useAuth } from "../../context/Auth";
import { useWarehouse } from "../../context/WarehouseContext";

import {
    useEmployeeDashboard,
    useDashboardMovements,
} from "../../features/dashboard/hooks/useDashboard";

import DashboardHeader
    from "../../features/dashboard/components/DashboardHeader";

import DashboardKpi
    from "../../features/dashboard/components/DashboardKpi";

import DashboardState
    from "../../features/dashboard/components/DashboardState";

import MovementChart
    from "../../features/dashboard/components/MovementChart";

import StockStatusChart
    from "../../features/dashboard/components/StockStatusChart";

import WarehousePerformance
    from "../../features/dashboard/components/WarehousePerformance";

import DashboardQuickActions
    from "../../features/dashboard/components/DashboardQuickActions";

// ============================================
// EMPLOYEE DASHBOARD
// ============================================

export default function EmployeeDashboard() {
    const { user } = useAuth();

    const isEmployee =
        user?.role === "ROLE_EMPLOYEE";

    const {
        selectedWarehouseId,
        isGlobalView,
        loading,
        isError,
        refreshWarehouses,
    } = useWarehouse();

    // ========================================
    // WAREHOUSE SELECTION
    // ========================================

    const warehouseId = isGlobalView
        ? null
        : selectedWarehouseId;

    const hasSelectedWarehouse =
        warehouseId !== null;

    // ========================================
    // DASHBOARD QUERIES
    // ========================================

    const query = useEmployeeDashboard(isEmployee);

    const movements = useDashboardMovements(
        warehouseId,
        undefined,
        isEmployee &&
        hasSelectedWarehouse &&
        !loading &&
        !isError
    );

    // ========================================
    // REFRESH DASHBOARD
    // ========================================

    const refresh = () => {
        if (!isEmployee) {
            return;
        }

        void query.refetch();

        if (
            hasSelectedWarehouse &&
            !loading &&
            !isError
        ) {
            void movements.refetch();
        }
    };

    // ========================================
    // ACCESS VALIDATION
    // ========================================

    if (!isEmployee) {
        return (
            <DashboardState
                error
                message="You do not have permission to access this dashboard."
            />
        );
    }

    // ========================================
    // WAREHOUSE LOADING AND ERROR STATES
    // ========================================

    if (loading) {
        return <DashboardState loading />;
    }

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

    // ========================================
    // DASHBOARD LOADING AND ERROR STATES
    // ========================================

    if (query.isPending) {
        return <DashboardState loading />;
    }

    if (!query.data) {
        return (
            <DashboardState
                error={query.isError}
                message="Unable to retrieve dashboard statistics."
                onRetry={refresh}
            />
        );
    }

    const data = query.data;

    // ========================================
    // SELECTED WAREHOUSE STATISTICS
    // ========================================

    const warehouse =
        warehouseId === null
            ? undefined
            : data.warehouses.find(
                (item) =>
                    item.warehouseId === warehouseId
            );

    if (hasSelectedWarehouse && !warehouse) {
        return (
            <DashboardState
                message="No inventory statistics are available for this warehouse."
                onRetry={refresh}
            />
        );
    }

    // ========================================
    // OPERATIONAL STATISTICS
    // ========================================

    const totalProducts =
        warehouse?.totalProducts ??
        data.totalProducts;

    const totalUnits =
        warehouse?.totalUnits ??
        data.totalUnits;

    const lowStockProducts =
        warehouse?.lowStockProducts ??
        data.lowStockProducts;

    const outOfStockProducts =
        warehouse?.outOfStockProducts ??
        data.outOfStockProducts;

    const healthyProducts = warehouse
        ? Math.max(
            0,
            warehouse.totalProducts -
            warehouse.lowStockProducts -
            warehouse.outOfStockProducts
        )
        : data.healthyProducts;

    const movementData = warehouse
        ? movements.data ?? []
        : data.dailyMovements;

    // ========================================
    // DASHBOARD INTERFACE
    // ========================================

    return (
        <div className="dv5-dashboard">

            {/* ========================================
                DASHBOARD HEADER
            ======================================== */}

            <DashboardHeader
                title={
                    warehouse?.warehouseName ??
                    "Employee Dashboard"
                }
                description={
                    warehouse
                        ? `Daily inventory operations — ${warehouse.warehouseCode}`
                        : "Monitor daily inventory operations across all warehouses."
                }
                generatedAt={data.generatedAt}
                refreshing={
                    query.isFetching ||
                    (
                        hasSelectedWarehouse &&
                        movements.isFetching
                    )
                }
                onRefresh={refresh}
            />

            {/* ========================================
                REFRESH WARNING
            ======================================== */}

            {query.isError && (
                <p role="alert">
                    Dashboard refresh failed.
                    Showing the last available data.
                </p>
            )}

            {/* ========================================
                OPERATIONAL KPIs
            ======================================== */}

            <div className="dv5-kpi-grid">

                <DashboardKpi
                    title="Active warehouses"
                    value={
                        warehouse
                            ? 1
                            : data.activeWarehouses
                    }
                    icon={Warehouse}
                    tone="blue"
                    description={
                        warehouse
                            ? "Selected warehouse"
                            : "Active storage locations"
                    }
                />

                <DashboardKpi
                    title="Total products"
                    value={totalProducts}
                    icon={Package}
                    tone="purple"
                    description="Products in inventory"
                />

                <DashboardKpi
                    title="Stock units"
                    value={totalUnits}
                    icon={Boxes}
                    tone="cyan"
                    description="Total inventory units"
                />

                <DashboardKpi
                    title="Healthy stock"
                    value={healthyProducts}
                    icon={CheckCircle}
                    tone="green"
                    description="Products above minimum stock"
                />

                <DashboardKpi
                    title="Low stock"
                    value={lowStockProducts}
                    icon={AlertTriangle}
                    tone="orange"
                    description="Products requiring replenishment"
                />

                <DashboardKpi
                    title="Out of stock"
                    value={outOfStockProducts}
                    icon={PackageX}
                    tone="red"
                    description="Products with zero stock"
                />

                {/* Global daily movement statistics */}

                {!warehouse && (
                    <>
                        <DashboardKpi
                            title="Today's entries"
                            value={data.todayEntries}
                            icon={ArrowDownToLine}
                            tone="green"
                            description="Incoming stock today"
                        />

                        <DashboardKpi
                            title="Today's exits"
                            value={data.todayExits}
                            icon={ArrowUpFromLine}
                            tone="blue"
                            description="Outgoing stock today"
                        />
                    </>
                )}

            </div>

            {/* ========================================
                EMPLOYEE QUICK ACTIONS
            ======================================== */}

            <DashboardQuickActions />

            {/* ========================================
                INVENTORY ANALYTICS
            ======================================== */}

            <div className="dv5-chart-grid">

                {/* Stock movement analytics */}

                {warehouse && movements.isPending ? (
                    <DashboardState loading />
                ) : warehouse &&
                movements.isError &&
                !movements.data ? (
                    <DashboardState
                        error
                        message="Unable to retrieve warehouse movements."
                        onRetry={() => {
                            void movements.refetch();
                        }}
                    />
                ) : (
                    <div>
                        {warehouse &&
                            movements.isError && (
                                <p role="alert">
                                    Movement refresh failed.
                                    Showing the last available data.
                                </p>
                            )}

                        <MovementChart
                            data={movementData}
                        />
                    </div>
                )}

                {/* Inventory health */}

                <StockStatusChart
                    healthy={healthyProducts}
                    low={lowStockProducts}
                    out={outOfStockProducts}
                />

            </div>

            {/* ========================================
                WAREHOUSE PERFORMANCE
                NO FINANCIAL INFORMATION
            ======================================== */}

            <WarehousePerformance
                data={
                    warehouse
                        ? [warehouse]
                        : data.warehouses
                }
                showFinancial={false}
            />

        </div>
    );
}