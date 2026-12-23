import { useState } from "react";
import { useNavigate } from "react-router-dom";

import {
    ArrowLeftRight,
    Clock,
    CheckCircle,
    XCircle,
    Plus,
    Eye,
    RefreshCw,
} from "lucide-react";

import { useAuth } from "../../context/Auth";

import {
    PageHeader,
    Button,
    Select,
    DataTable,
    Pagination,
    StatusBadge,
    KpiCard,
    LoadingSpinner,
    ErrorState,
    type DataTableColumn,
} from "../../components/ui";

import {
    useTransfers,
    useTransferCounts,
} from "../../features/transfers/hooks/useTransfers";

import type {
    StockTransferResponse,
    TransferStatus,
} from "../../types";

export default function TransfersPage() {
    const navigate = useNavigate();
    const { user } = useAuth();

    const [status, setStatus] =
        useState<TransferStatus | "ALL">("ALL");

    const [page, setPage] = useState(0);
    const [size, setSize] = useState(20);

    const counts = useTransferCounts(user?.role);

    const query = useTransfers(user?.role, {
        page,
        size,
        status: status === "ALL"
            ? undefined
            : status,
    });

    const columns: DataTableColumn<StockTransferResponse>[] = [
        {
            key: "reference",
            header: "Reference",
            render: (transfer) => (
                <strong>{transfer.reference}</strong>
            ),
        },
        {
            key: "source",
            header: "Source",
            render: (transfer) =>
                transfer.sourceWarehouseName,
        },
        {
            key: "destination",
            header: "Destination",
            render: (transfer) =>
                transfer.destinationWarehouseName,
        },
        {
            key: "products",
            header: "Products",
            render: (transfer) =>
                transfer.totalProducts,
        },
        {
            key: "quantity",
            header: "Quantity",
            render: (transfer) =>
                transfer.totalQuantity,
        },
        {
            key: "status",
            header: "Status",
            render: (transfer) => (
                <StatusBadge status={transfer.status} />
            ),
        },
        {
            key: "createdAt",
            header: "Created at",
            render: (transfer) =>
                new Date(
                    transfer.createdAt
                ).toLocaleString("fr-TN", {
                    timeZone: "Africa/Tunis",
                }),
        },
        {
            key: "actions",
            header: "Actions",
            render: (transfer) => (
                <Button
                    size="sm"
                    variant="outline"
                    leftIcon={<Eye size={16} />}
                    onClick={() =>
                        navigate(`/transfers/${transfer.id}`)
                    }
                >
                    Details
                </Button>
            ),
        },
    ];

    return (
        <div className="tr-page">
            <PageHeader
                title="Stock transfers"
                description="Manage warehouse-to-warehouse inventory transfers."
                breadcrumbs={[
                    { label: "Transfers" },
                ]}
                actions={
                    <Button
                        leftIcon={<Plus size={18} />}
                        onClick={() =>
                            navigate("/transfers/new")
                        }
                    >
                        New transfer
                    </Button>
                }
            />

            <div className="sf-kpi-grid">
                <KpiCard
                    title="Total transfers"
                    value={counts.data?.total ?? "—"}
                    icon={ArrowLeftRight}
                    tone="blue"
                    loading={counts.isPending}
                />

                <KpiCard
                    title="Pending"
                    value={counts.data?.pending ?? "—"}
                    icon={Clock}
                    tone="orange"
                    loading={counts.isPending}
                />

                <KpiCard
                    title="Completed"
                    value={counts.data?.completed ?? "—"}
                    icon={CheckCircle}
                    tone="green"
                    loading={counts.isPending}
                />

                <KpiCard
                    title="Cancelled"
                    value={counts.data?.cancelled ?? "—"}
                    icon={XCircle}
                    tone="red"
                    loading={counts.isPending}
                />
            </div>

            <div className="tr-toolbar">
                <Select
                    aria-label="Transfer status"
                    value={status}
                    options={[
                        { value: "ALL", label: "All statuses" },
                        { value: "PENDING", label: "Pending" },
                        { value: "COMPLETED", label: "Completed" },
                        { value: "CANCELLED", label: "Cancelled" },
                    ]}
                    onChange={(event) => {
                        setStatus(
                            event.target.value as
                                TransferStatus | "ALL"
                        );

                        setPage(0);
                    }}
                />

                <Button
                    variant="outline"
                    loading={query.isFetching}
                    leftIcon={<RefreshCw size={16} />}
                    onClick={() => {
                        void query.refetch();
                        void counts.refetch();
                    }}
                >
                    Refresh
                </Button>
            </div>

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
                    <DataTable
                        columns={columns}
                        data={query.data?.content ?? []}
                        rowKey={(transfer) => transfer.id}
                        emptyTitle="No transfers found"
                        emptyDescription="Create a transfer to distribute inventory."
                    />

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
        </div>
    );
}