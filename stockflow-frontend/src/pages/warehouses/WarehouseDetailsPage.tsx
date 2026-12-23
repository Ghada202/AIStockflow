import {
    Link,
    useParams,
} from "react-router-dom";

import {
    ArrowLeft,
    Warehouse,
    Package,
    Boxes,
    Wallet,
    Pencil,
    Archive,
    RotateCcw,
    Star,
    LayoutDashboard,
} from "lucide-react";

import { useAuth } from "../../context/Auth";

import {
    useWarehouse,
} from "../../context/WarehouseContext";

import {
    useWarehouseDetails,
    useArchiveWarehouse,
    useRestoreWarehouse,
    useSetDefaultWarehouse,
} from "../../features/warehouses/hooks/useWarehouses";

import DashboardKpi
    from "../../features/dashboard/components/DashboardKpi";

import DashboardState
    from "../../features/dashboard/components/DashboardState";

import {
    formatDateTime,
} from "../../features/dashboard/utils/formatters";

export default function WarehouseDetailsPage() {
    const { id } = useParams();
    const warehouseId = Number(id);

    const { user } = useAuth();

    const { selectWarehouse } = useWarehouse();

    const query = useWarehouseDetails(
        warehouseId,
        user?.role
    );

    const archive = useArchiveWarehouse();
    const restore = useRestoreWarehouse();
    const setDefault = useSetDefaultWarehouse();

    const isAdmin = user?.role === "ROLE_ADMIN";

    const busy =
        archive.isPending ||
        restore.isPending ||
        setDefault.isPending;

    if (
        !Number.isSafeInteger(warehouseId) ||
        warehouseId <= 0
    ) {
        return (
            <DashboardState
                error
                message="Invalid warehouse ID."
            />
        );
    }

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

    const warehouse = query.data;

    const handleArchive = () => {
        if (
            !isAdmin ||
            busy ||
            warehouse.defaultWarehouse ||
            !warehouse.active
        ) {
            return;
        }

        if (window.confirm(
            `Archive ${warehouse.name}?`
        )) {
            archive.mutate(warehouseId);
        }
    };

    const handleRestore = () => {
        if (!isAdmin || busy || warehouse.active) {
            return;
        }

        if (window.confirm(
            `Restore ${warehouse.name}?`
        )) {
            restore.mutate(warehouseId);
        }
    };

    const handleSetDefault = () => {
        if (
            !isAdmin ||
            busy ||
            !warehouse.active ||
            warehouse.defaultWarehouse
        ) {
            return;
        }

        if (window.confirm(
            `Set ${warehouse.name} as default warehouse?`
        )) {
            setDefault.mutate(warehouseId);
        }
    };

    return (
        <div className="wh-page">
            <Link
                to="/warehouses"
                className="wh-back"
            >
                <ArrowLeft size={17} />
                Back to warehouses
            </Link>

            <div className="wh-page-header">
                <div>
                    <h1>{warehouse.name}</h1>
                    <p>{warehouse.code}</p>
                </div>

                <span
                    className={
                        warehouse.active
                            ? "wh-status active"
                            : "wh-status archived"
                    }
                >
                    {warehouse.active
                        ? "Active"
                        : "Archived"}
                </span>
            </div>

            <div className="dv5-kpi-grid">
                <DashboardKpi
                    title="Total products"
                    value={warehouse.totalProducts}
                    icon={Package}
                />

                <DashboardKpi
                    title="Stock units"
                    value={warehouse.totalUnits}
                    icon={Boxes}
                    tone="cyan"
                />

                <DashboardKpi
                    title="Stock valuation"
                    value={warehouse.totalStockValue}
                    icon={Wallet}
                    currency
                    tone="green"
                />
            </div>

            <section className="wh-card">
                <div className="wh-card-header">
                    <div className="wh-icon">
                        <Warehouse size={24} />
                    </div>

                    <h2>Warehouse information</h2>
                </div>

                <dl className="wh-details-grid">
                    <div>
                        <dt>Code</dt>
                        <dd>{warehouse.code}</dd>
                    </div>

                    <div>
                        <dt>Name</dt>
                        <dd>{warehouse.name}</dd>
                    </div>

                    <div>
                        <dt>City</dt>
                        <dd>{warehouse.city || "—"}</dd>
                    </div>

                    <div>
                        <dt>Phone</dt>
                        <dd>{warehouse.phone || "—"}</dd>
                    </div>

                    <div>
                        <dt>Email</dt>
                        <dd>{warehouse.email || "—"}</dd>
                    </div>

                    <div>
                        <dt>Address</dt>
                        <dd>{warehouse.address || "—"}</dd>
                    </div>

                    <div>
                        <dt>Created at</dt>
                        <dd>
                            {formatDateTime(
                                warehouse.createdAt
                            )}
                        </dd>
                    </div>

                    <div>
                        <dt>Updated at</dt>
                        <dd>
                            {formatDateTime(
                                warehouse.updatedAt
                            )}
                        </dd>
                    </div>

                    <div>
                        <dt>Default warehouse</dt>
                        <dd>
                            {warehouse.defaultWarehouse
                                ? "Yes"
                                : "No"}
                        </dd>
                    </div>
                </dl>
            </section>

            <section className="wh-card">
                <h2>Warehouse actions</h2>

                <div className="wh-actions">
                    {warehouse.active && (
                        <Link
                            className="wh-button"
                            to={
                                isAdmin
                                    ? "/admin/dashboard"
                                    : "/manager/dashboard"
                            }
                            onClick={() =>
                                selectWarehouse(warehouseId)
                            }
                        >
                            <LayoutDashboard size={17} />
                            View dashboard
                        </Link>
                    )}

                    {isAdmin && warehouse.active && (
                        <>
                            <Link
                                className="wh-button"
                                to={`/warehouses/${warehouseId}/edit`}
                            >
                                <Pencil size={17} />
                                Edit warehouse
                            </Link>

                            {!warehouse.defaultWarehouse && (
                                <>
                                    <button
                                        className="wh-button"
                                        disabled={busy}
                                        onClick={handleSetDefault}
                                    >
                                        <Star size={17} />
                                        Set as default
                                    </button>

                                    <button
                                        className="wh-button wh-danger"
                                        disabled={busy}
                                        onClick={handleArchive}
                                    >
                                        <Archive size={17} />
                                        Archive
                                    </button>
                                </>
                            )}
                        </>
                    )}

                    {isAdmin && !warehouse.active && (
                        <button
                            className="wh-button wh-primary"
                            disabled={busy}
                            onClick={handleRestore}
                        >
                            <RotateCcw size={17} />
                            Restore warehouse
                        </button>
                    )}
                </div>

                {busy && (
                    <p role="status">
                        Updating warehouse...
                    </p>
                )}

                {warehouse.defaultWarehouse && (
                    <p>
                        Set another warehouse as default
                        before archiving this one.
                    </p>
                )}
            </section>
        </div>
    );
}