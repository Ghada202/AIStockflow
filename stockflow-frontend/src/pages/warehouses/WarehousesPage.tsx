import { useState } from "react";
import { Link, useLocation } from "react-router-dom";

import {
    Warehouse,
    Archive,
    CheckCircle,
    Plus,
    RefreshCw,
} from "lucide-react";

import { useAuth } from "../../context/Auth";

import {
    useWarehouses,
    type WarehouseFilter,
} from "../../features/warehouses/hooks/useWarehouses";

import WarehouseCard
    from "../../features/warehouses/components/WarehouseCard";

import WarehouseFilters
    from "../../features/warehouses/components/WarehouseFilters";

import DashboardKpi
    from "../../features/dashboard/components/DashboardKpi";

import DashboardState
    from "../../features/dashboard/components/DashboardState";

export default function WarehousesPage() {
    const { user } = useAuth();
    const location = useLocation();

    const isAdmin = user?.role === "ROLE_ADMIN";

    const [search, setSearch] = useState("");

    const [filter, setFilter] =
        useState<WarehouseFilter>(
            location.pathname.endsWith("/archived")
                ? "archived"
                : "active"
        );

    const query = useWarehouses(user?.role, "all");

    if (query.isPending) {
        return <DashboardState loading />;
    }

    if (!query.data) {
        return (
            <DashboardState
                error={query.isError}
                onRetry={() => {
                    void query.refetch();
                }}
            />
        );
    }

    const warehouses = query.data;

    const activeCount = warehouses.filter(
        (item) => item.active
    ).length;

    const archivedCount =
        warehouses.length - activeCount;

    const keyword = search.trim().toLowerCase();

    const filtered = warehouses.filter((item) => {
        const matchesStatus =
            filter === "all" ||
            (filter === "active" && item.active) ||
            (filter === "archived" && !item.active);

        const matchesSearch = [
            item.name,
            item.code,
            item.city ?? "",
        ].some((value) =>
            value.toLowerCase().includes(keyword)
        );

        return matchesStatus && matchesSearch;
    });

    return (
        <div className="wh-page">
            <div className="wh-page-header">
                <div>
                    <h1>Warehouses</h1>
                    <p>Manage your inventory locations.</p>
                </div>

                <div className="wh-actions">
                    <button
                        className="wh-button"
                        disabled={query.isFetching}
                        onClick={() => {
                            void query.refetch();
                        }}
                    >
                        <RefreshCw
                            size={17}
                            className={
                                query.isFetching
                                    ? "dv5-spin"
                                    : ""
                            }
                        />
                        Refresh
                    </button>

                    {isAdmin && (
                        <Link
                            className="wh-button wh-primary"
                            to="/warehouses/new"
                        >
                            <Plus size={18} />
                            New warehouse
                        </Link>
                    )}
                </div>
            </div>

            {query.isError && (
                <p role="alert">
                    Refresh failed. Showing cached data.
                </p>
            )}

            <div className="dv5-kpi-grid">
                <DashboardKpi
                    title="Total warehouses"
                    value={warehouses.length}
                    icon={Warehouse}
                />

                <DashboardKpi
                    title="Active warehouses"
                    value={activeCount}
                    icon={CheckCircle}
                    tone="green"
                />

                <DashboardKpi
                    title="Archived warehouses"
                    value={archivedCount}
                    icon={Archive}
                    tone="orange"
                />
            </div>

            <WarehouseFilters
                search={search}
                filter={filter}
                onSearchChange={setSearch}
                onFilterChange={setFilter}
            />

            <p className="wh-result-count">
                {filtered.length} warehouses found
            </p>

            {filtered.length === 0 ? (
                <DashboardState
                    message="No matching warehouses found."
                />
            ) : (
                <div className="wh-card-grid">
                    {filtered.map((warehouse) => (
                        <WarehouseCard
                            key={warehouse.id}
                            warehouse={warehouse}
                            canManage={isAdmin}
                        />
                    ))}
                </div>
            )}
        </div>
    );
}