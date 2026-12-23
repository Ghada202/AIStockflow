import { useState } from "react";

import {
    Bell,
    AlertTriangle,
    CheckCircle,
    PackageX,
    RefreshCw,
} from "lucide-react";

import { useAuth } from "../../context/Auth";
import { PERMISSIONS } from "../../config/permissions";

import {
    PageHeader,
    Button,
    Select,
    KpiCard,
    Pagination,
    EmptyState,
    ErrorState,
    LoadingSpinner,
    ConfirmDialog,
} from "../../components/ui";

import {
    useNotifications,
    useNotificationStats,
    useResolveNotification,
} from "../../features/notifications/hooks/useNotifications";

import NotificationCard
    from "../../features/notifications/components/NotificationCard";

import type {
    NotificationScope,
    NotificationType,
    NotificationFilters,
    NotificationResponse,
} from "../../types";

const SCOPE_OPTIONS = [
    { value: "ALL", label: "All scopes" },
    { value: "GLOBAL", label: "Global" },
    { value: "WAREHOUSE", label: "Warehouse" },
    { value: "TRANSFER", label: "Transfer" },
];

const TYPE_OPTIONS = [
    { value: "ALL", label: "All types" },
    { value: "LOW_STOCK", label: "Global low stock" },
    { value: "OUT_OF_STOCK", label: "Global out of stock" },
    {
        value: "WAREHOUSE_LOW_STOCK",
        label: "Warehouse low stock",
    },
    {
        value: "WAREHOUSE_OUT_OF_STOCK",
        label: "Warehouse out of stock",
    },
    {
        value: "TRANSFER_PENDING",
        label: "Transfer pending",
    },
    {
        value: "TRANSFER_COMPLETED",
        label: "Transfer completed",
    },
    {
        value: "TRANSFER_CANCELLED",
        label: "Transfer cancelled",
    },
];

export default function NotificationsPage() {
    const { user, can } = useAuth();

    const [scope, setScope] =
        useState<NotificationScope | "ALL">("ALL");

    const [type, setType] =
        useState<NotificationType | "ALL">("ALL");

    const [resolution, setResolution] =
        useState("ALL");

    const [page, setPage] = useState(0);
    const [size, setSize] = useState(20);

    const [selected, setSelected] =
        useState<NotificationResponse | null>(null);

    const filters: NotificationFilters = {
        page,
        size,

        scope:
            scope === "ALL"
                ? undefined
                : scope,

        type:
            type === "ALL"
                ? undefined
                : type,

        resolved:
            resolution === "ALL"
                ? undefined
                : resolution === "RESOLVED",
    };

    const query = useNotifications(
        user?.role,
        filters
    );

    const stats = useNotificationStats(user?.role);

    const resolveMutation = useResolveNotification();

    const allowedToResolve = can(
        PERMISSIONS.NOTIFICATION_RESOLVE
    );

    const resetFilters = () => {
        setScope("ALL");
        setType("ALL");
        setResolution("ALL");
        setPage(0);
    };

    const confirmResolution = async () => {
        if (!selected || !allowedToResolve) {
            return;
        }

        try {
            await resolveMutation.mutateAsync(
                selected.id
            );

            setSelected(null);

            // Avoid an empty last page after resolution.
            setPage(0);
        } catch {
            // API errors are displayed by the mutation.
        }
    };

    const outOfStock = stats.data
        ? stats.data.globalOutOfStock +
        stats.data.warehouseOutOfStock
        : "—";

    return (
        <div className="nt-page">
            <PageHeader
                title="Notification center"
                description="Monitor stock alerts and warehouse transfer activity."
                breadcrumbs={[
                    { label: "Notifications" },
                ]}
                actions={
                    <Button
                        variant="outline"
                        loading={
                            query.isFetching ||
                            stats.isFetching
                        }
                        leftIcon={<RefreshCw size={17} />}
                        onClick={() => {
                            void query.refetch();
                            void stats.refetch();
                        }}
                    >
                        Refresh
                    </Button>
                }
            />

            <div className="sf-kpi-grid">
                <KpiCard
                    title="Total notifications"
                    value={
                        stats.data?.totalNotifications ?? "—"
                    }
                    icon={Bell}
                    tone="blue"
                    loading={stats.isPending}
                />

                <KpiCard
                    title="Unresolved"
                    value={
                        stats.data?.unresolvedNotifications ?? "—"
                    }
                    icon={AlertTriangle}
                    tone="orange"
                    loading={stats.isPending}
                />

                <KpiCard
                    title="Resolved"
                    value={
                        stats.data?.resolvedNotifications ?? "—"
                    }
                    icon={CheckCircle}
                    tone="green"
                    loading={stats.isPending}
                />

                <KpiCard
                    title="Out-of-stock alerts"
                    value={outOfStock}
                    icon={PackageX}
                    tone="red"
                    loading={stats.isPending}
                />
            </div>

            {stats.isError && (
                <p role="alert">
                    Notification statistics could not be loaded.
                </p>
            )}

            <section className="nt-panel">
                <div className="nt-panel-header">
                    <h2>Notification statistics</h2>

                    <span className="nt-live">
                        <span />
                        Auto-refresh: 30s
                    </span>
                </div>

                <div className="nt-stats-grid">
                    {[
                        {
                            label: "Global low stock",
                            value: stats.data?.globalLowStock,
                        },
                        {
                            label: "Global out of stock",
                            value: stats.data?.globalOutOfStock,
                        },
                        {
                            label: "Warehouse low stock",
                            value: stats.data?.warehouseLowStock,
                        },
                        {
                            label: "Warehouse out of stock",
                            value: stats.data?.warehouseOutOfStock,
                        },
                        {
                            label: "Pending transfers",
                            value: stats.data?.pendingTransferAlerts,
                        },
                        {
                            label: "Completed transfer alerts",
                            value: stats.data?.completedTransferAlerts,
                        },
                        {
                            label: "Cancelled transfer alerts",
                            value: stats.data?.cancelledTransferAlerts,
                        },
                    ].map((item) => (
                        <div key={item.label}>
                            <span>{item.label}</span>
                            <strong>{item.value ?? "—"}</strong>
                        </div>
                    ))}
                </div>
            </section>

            <section className="nt-panel">
                <div className="nt-panel-header">
                    <h2>Filter notifications</h2>

                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={resetFilters}
                    >
                        Reset filters
                    </Button>
                </div>

                <div className="nt-filters">
                    <Select
                        label="Scope"
                        value={scope}
                        options={SCOPE_OPTIONS}
                        onChange={(event) => {
                            setScope(
                                event.target.value as
                                    NotificationScope | "ALL"
                            );

                            setType("ALL");
                            setPage(0);
                        }}
                    />

                    <Select
                        label="Notification type"
                        value={type}
                        options={TYPE_OPTIONS}
                        onChange={(event) => {
                            setType(
                                event.target.value as
                                    NotificationType | "ALL"
                            );

                            setPage(0);
                        }}
                    />

                    <Select
                        label="Resolution"
                        value={resolution}
                        options={[
                            {
                                value: "ALL",
                                label: "All notifications",
                            },
                            {
                                value: "UNRESOLVED",
                                label: "Unresolved",
                            },
                            {
                                value: "RESOLVED",
                                label: "Resolved",
                            },
                        ]}
                        onChange={(event) => {
                            setResolution(event.target.value);
                            setPage(0);
                        }}
                    />
                </div>
            </section>

            {query.isPending ? (
                <LoadingSpinner />
            ) : query.isError ? (
                <ErrorState
                    onRetry={() => {
                        void query.refetch();
                    }}
                />
            ) : (
                <>
                    <p className="nt-result-count">
                        {query.data?.totalElements ?? 0}
                        {" notifications found"}
                    </p>

                    {(query.data?.content.length ?? 0) === 0 ? (
                        <EmptyState
                            icon={Bell}
                            title="No notifications found"
                            description="No notifications match your current filters."
                            actionLabel="Reset filters"
                            onAction={resetFilters}
                        />
                    ) : (
                        <div className="nt-list">
                            {query.data?.content.map(
                                (notification) => (
                                    <NotificationCard
                                        key={notification.id}
                                        notification={notification}
                                        canResolve={allowedToResolve}
                                        resolving={
                                            resolveMutation.isPending &&
                                            selected?.id === notification.id
                                        }
                                        onResolve={() =>
                                            setSelected(notification)
                                        }
                                    />
                                )
                            )}
                        </div>
                    )}

                    <Pagination
                        page={query.data?.number ?? page}
                        size={size}
                        totalElements={
                            query.data?.totalElements ?? 0
                        }
                        totalPages={
                            query.data?.totalPages ?? 0
                        }
                        onPageChange={setPage}
                        onSizeChange={(value) => {
                            setSize(value);
                            setPage(0);
                        }}
                    />
                </>
            )}

            <ConfirmDialog
                open={selected !== null}
                title="Resolve notification?"
                description={
                    selected?.message ??
                    "Confirm notification resolution."
                }
                confirmText="Resolve"
                cancelText="Cancel"
                variant="primary"
                loading={resolveMutation.isPending}
                onClose={() => {
                    if (!resolveMutation.isPending) {
                        setSelected(null);
                    }
                }}
                onConfirm={confirmResolution}
            />
        </div>
    );
}