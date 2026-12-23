import { useState } from "react";
import { useParams } from "react-router-dom";

import {
    Warehouse,
    ArrowRight,
    CheckCircle,
    XCircle,
    Clock,
} from "lucide-react";

import { useAuth } from "../../context/Auth";

import {
    PageHeader,
    Button,
    StatusBadge,
    DataTable,
    ConfirmDialog,
    LoadingSpinner,
    ErrorState,
    type DataTableColumn,
} from "../../components/ui";

import {
    useTransferDetails,
    useCompleteTransfer,
    useCancelTransfer,
} from "../../features/transfers/hooks/useTransfers";

import type {
    StockTransferItemResponse,
} from "../../types";

function formatDate(value?: string | null) {
    if (!value) return "—";

    return new Date(value).toLocaleString(
        "fr-TN",
        {
            timeZone: "Africa/Tunis",
        }
    );
}

export default function TransferDetailsPage() {
    const { id } = useParams();
    const { user, can } = useAuth();

    const transferId = Number(id);

    const query = useTransferDetails(
        transferId,
        user?.role
    );

    const completeMutation = useCompleteTransfer();
    const cancelMutation = useCancelTransfer();

    const [action, setAction] =
        useState<"complete" | "cancel" | null>(null);

    const busy =
        completeMutation.isPending ||
        cancelMutation.isPending;

    const columns:
        DataTableColumn<StockTransferItemResponse>[] = [
        {
            key: "product",
            header: "Product",
            render: (item) => item.productName,
        },
        {
            key: "sku",
            header: "SKU",
            render: (item) => item.productSku,
        },
        {
            key: "barcode",
            header: "Barcode",
            render: (item) => item.barcode ?? "—",
        },
        {
            key: "quantity",
            header: "Quantity",
            align: "right",
            render: (item) => (
                <strong>{item.quantity}</strong>
            ),
        },
    ];

    if (
        !Number.isSafeInteger(transferId) ||
        transferId <= 0
    ) {
        return (
            <ErrorState
                title="Invalid transfer ID"
            />
        );
    }

    if (query.isPending) {
        return <LoadingSpinner />;
    }

    if (query.isError || !query.data) {
        return (
            <ErrorState
                onRetry={() => {
                    void query.refetch();
                }}
            />
        );
    }

    const transfer = query.data;

    const pending = transfer.status === "PENDING";

    const confirmAction = async () => {
        if (!pending || busy) return;

        try {
            if (action === "complete") {
                await completeMutation.mutateAsync(
                    transferId
                );
            } else if (action === "cancel") {
                await cancelMutation.mutateAsync(
                    transferId
                );
            }

            setAction(null);
        } catch {
            // Keep dialog open and refresh transfer status.
            void query.refetch();
        }
    };

    return (
        <div className="tr-page">
            <PageHeader
                title={transfer.reference}
                description="Stock transfer details"
                backTo="/transfers"
                breadcrumbs={[
                    {
                        label: "Transfers",
                        href: "/transfers",
                    },
                    {
                        label: transfer.reference,
                    },
                ]}
                actions={
                    <StatusBadge
                        status={transfer.status}
                    />
                }
            />

            <div className="tr-warehouse-grid">
                <section className="tr-panel tr-warehouse">
                    <Warehouse size={32} />

                    <span>Source warehouse</span>

                    <h2>
                        {transfer.sourceWarehouseName}
                    </h2>

                    <small>
                        {transfer.sourceWarehouseCode}
                    </small>
                </section>

                <div className="tr-arrow">
                    <ArrowRight size={28} />
                </div>

                <section className="tr-panel tr-warehouse">
                    <Warehouse size={32} />

                    <span>Destination warehouse</span>

                    <h2>
                        {transfer.destinationWarehouseName}
                    </h2>

                    <small>
                        {transfer.destinationWarehouseCode}
                    </small>
                </section>
            </div>

            <section className="tr-panel">
                <h2>Transferred products</h2>

                <DataTable
                    columns={columns}
                    data={transfer.items}
                    rowKey={(item) => item.id}
                />

                <div className="tr-summary-grid">
                    <div>
                        <span>Total products</span>
                        <strong>
                            {transfer.totalProducts}
                        </strong>
                    </div>

                    <div>
                        <span>Total quantity</span>
                        <strong>
                            {transfer.totalQuantity}
                        </strong>
                    </div>
                </div>
            </section>

            <section className="tr-panel">
                <h2>Transfer information</h2>

                <div className="tr-summary-grid">
                    <div>
                        <span>Created by</span>
                        <strong>
                            {transfer.userFullName}
                        </strong>
                    </div>

                    <div>
                        <span>Created at</span>
                        <strong>
                            {formatDate(transfer.createdAt)}
                        </strong>
                    </div>

                    <div>
                        <span>Completed by</span>
                        <strong>
                            {transfer.completedByFullName ?? "—"}
                        </strong>
                    </div>

                    <div>
                        <span>Completed at</span>
                        <strong>
                            {formatDate(transfer.completedAt)}
                        </strong>
                    </div>

                    <div>
                        <span>Cancelled at</span>
                        <strong>
                            {formatDate(transfer.cancelledAt)}
                        </strong>
                    </div>
                </div>

                <div className="tr-note">
                    <strong>Reason</strong>

                    <p>
                        {transfer.reason || "No reason provided"}
                    </p>
                </div>
            </section>

            <section className="tr-panel">
                <h2>Transfer history</h2>

                <div className="tr-timeline">
                    <div className="tr-event">
                        <Clock size={20} />

                        <div>
                            <strong>Transfer created</strong>
                            <p>
                                {formatDate(transfer.createdAt)}
                            </p>
                        </div>
                    </div>

                    {pending && (
                        <div className="tr-event">
                            <Clock size={20} />

                            <div>
                                <strong>
                                    Awaiting completion
                                </strong>

                                <p>No stock changes yet.</p>
                            </div>
                        </div>
                    )}

                    {transfer.status === "COMPLETED" && (
                        <div className="tr-event completed">
                            <CheckCircle size={20} />

                            <div>
                                <strong>Transfer completed</strong>

                                <p>
                                    {formatDate(
                                        transfer.completedAt
                                    )}
                                </p>
                            </div>
                        </div>
                    )}

                    {transfer.status === "CANCELLED" && (
                        <div className="tr-event cancelled">
                            <XCircle size={20} />

                            <div>
                                <strong>Transfer cancelled</strong>

                                <p>
                                    {formatDate(
                                        transfer.cancelledAt
                                    )}
                                </p>
                            </div>
                        </div>
                    )}
                </div>
            </section>

            {pending && (
                <div className="tr-actions">
                    {can("transfer:cancel") && (
                        <Button
                            variant="danger"
                            disabled={busy}
                            leftIcon={<XCircle size={18} />}
                            onClick={() => setAction("cancel")}
                        >
                            Cancel transfer
                        </Button>
                    )}

                    {can("transfer:complete") && (
                        <Button
                            disabled={busy}
                            leftIcon={<CheckCircle size={18} />}
                            onClick={() => setAction("complete")}
                        >
                            Complete transfer
                        </Button>
                    )}
                </div>
            )}

            <ConfirmDialog
                open={action !== null}
                title={
                    action === "complete"
                        ? "Complete transfer?"
                        : "Cancel transfer?"
                }
                description={
                    action === "complete"
                        ? "Stock will be removed from the source and added to the destination warehouse. This operation cannot be reversed directly."
                        : "This pending transfer will be cancelled without changing stock quantities."
                }
                confirmText={
                    action === "complete"
                        ? "Complete transfer"
                        : "Cancel transfer"
                }
                cancelText="Go back"
                variant={
                    action === "complete"
                        ? "primary"
                        : "danger"
                }
                loading={busy}
                onClose={() => {
                    if (!busy) setAction(null);
                }}
                onConfirm={confirmAction}
            />
        </div>
    );
}