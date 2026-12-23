import {
    useEffect,
    useState,
} from "react";

import type {
    PurchaseReceiptResponse,
} from "../../../types/commercial";

import {
    usePurchaseOrderSummaries,
    usePurchaseOrderSummary,
    getCommercialErrorMessage,
} from "../../../hooks/commercial";

import {
    PurchaseOrderStatusBadge,
} from "../../purchase-orders";

import {
    ReceiptProgress,
} from "../components/ReceiptProgress";

import {
    PurchaseReceiptForm,
} from "../components/PurchaseReceiptForm";

import {
    PurchaseReceiptHistory,
} from "../components/PurchaseReceiptHistory";

import {
    canReceivePurchase,
} from "../utils/receiptValidation";

import "../purchase-receipts.css";
import "../../purchase-orders/purchase-orders.css";

interface WarehouseOption {
    id: number;
    name: string;
}

interface Props {
    canAccess: boolean;

    warehouses?: WarehouseOption[];

    initialPurchaseId?: number;
    onSelectPurchase?: (id: number) => void;
}

export default function PurchaseReceiptsPage({
                                                 canAccess,
                                                 warehouses = [],
                                                 initialPurchaseId,
                                                 onSelectPurchase,
                                             }: Props) {
    const [keyword, setKeyword] =
        useState("");

    const [debouncedKeyword, setDebouncedKeyword] =
        useState("");

    const [warehouseId, setWarehouseId] =
        useState(0);

    const [page, setPage] =
        useState(0);

    const [status, setStatus] =
        useState<
            "" |
            "CONFIRMED" |
            "PARTIALLY_RECEIVED" |
            "RECEIVED"
        >("");

    const [selectedPurchaseId, setSelectedPurchaseId] =
        useState<number | null>(
            initialPurchaseId ?? null
        );

    const [formOpen, setFormOpen] =
        useState(false);

    const [message, setMessage] =
        useState("");

    useEffect(() => {
        const timeout = window.setTimeout(() => {
            setDebouncedKeyword(keyword.trim());
            setPage(0);
        }, 350);

        return () =>
            window.clearTimeout(timeout);
    }, [keyword]);

    useEffect(() => {
        setSelectedPurchaseId(canAccess ? initialPurchaseId ?? null : null);
        setFormOpen(false);
        setMessage("");
    }, [initialPurchaseId, canAccess]);

    const purchasesQuery =
        usePurchaseOrderSummaries(
            {
                page,
                size: 20,
                keyword:
                    debouncedKeyword || undefined,
                warehouseId:
                    warehouseId || undefined,
                status:
                    status || undefined,
            },
            canAccess
        );

    const purchaseQuery =
        usePurchaseOrderSummary(
            selectedPurchaseId ?? 0,
            canAccess &&
            selectedPurchaseId !== null
        );

    const result = purchasesQuery.data;

    const selectedPurchase =
        purchaseQuery.data;

    useEffect(() => {
        if (
            result &&
            !purchasesQuery.isPlaceholderData &&
            page >= result.totalPages &&
            page > 0
        ) {
            setPage(
                Math.max(
                    0,
                    result.totalPages - 1
                )
            );
        }
    }, [
        result,
        page,
        purchasesQuery.isPlaceholderData,
    ]);

    function selectPurchase(id: number) {
        setSelectedPurchaseId(id);
        onSelectPurchase?.(id);
        setFormOpen(false);
        setMessage("");
    }

    function handleSuccess(
        receipt: PurchaseReceiptResponse
    ) {
        setFormOpen(false);

        setMessage(
            `Reception ${receipt.reference} recorded successfully.`
        );
    }

    function getWarehouseName(
        id: number
    ): string {
        return warehouses.find(
            (warehouse) => warehouse.id === id
        )?.name ?? `Warehouse #${id}`;
    }

    if (!canAccess) {
        return (
            <section className="pr-page">
                <div className="pr-empty">
                    <h2>Access denied</h2>

                    <p>
                        You do not have permission
                        to access purchase receipts.
                    </p>
                </div>
            </section>
        );
    }

    return (
        <section className="pr-page">
            <header className="pr-header">
                <div>
                    <h1>Purchase Receipts</h1>

                    <p>
                        Receive supplier deliveries
                        and track inventory entries.
                    </p>
                </div>
            </header>

            {message && (
                <div
                    className="pr-alert pr-alert-success"
                    role="status"
                >
                    {message}
                </div>
            )}

            <section className="pr-panel">
                <header className="pr-panel-header">
                    <h2>Select purchase order</h2>
                </header>

                <div className="pr-filters">
                    <input
                        type="search"
                        aria-label="Search purchase orders"
                        placeholder="Search purchase orders..."
                        maxLength={100}
                        value={keyword}
                        onChange={(event) =>
                            setKeyword(
                                event.target.value
                            )
                        }
                    />

                    <select
                        aria-label="Purchase status"
                        value={status}
                        onChange={(event) => {
                            setStatus(
                                event.target.value as
                                    typeof status
                            );

                            setPage(0);
                        }}
                    >
                        <option value="">
                            All statuses
                        </option>

                        <option value="CONFIRMED">
                            Confirmed
                        </option>

                        <option value="PARTIALLY_RECEIVED">
                            Partially received
                        </option>

                        <option value="RECEIVED">
                            Received
                        </option>
                    </select>

                    <select
                        aria-label="Warehouse"
                        value={warehouseId}
                        onChange={(event) => {
                            setWarehouseId(
                                Number(event.target.value)
                            );

                            setPage(0);
                        }}
                    >
                        <option value={0}>
                            All warehouses
                        </option>

                        {warehouses.map(
                            (warehouse) => (
                                <option
                                    key={warehouse.id}
                                    value={warehouse.id}
                                >
                                    {warehouse.name}
                                </option>
                            )
                        )}
                    </select>
                </div>

                {purchasesQuery.isPending && (
                    <div className="pr-empty">
                        Loading purchase orders...
                    </div>
                )}

                {purchasesQuery.isError && (
                    <div className="pr-empty">
                        <p className="pr-error">
                            {getCommercialErrorMessage(
                                purchasesQuery.error
                            )}
                        </p>

                        <button
                            type="button"
                            onClick={() =>
                                purchasesQuery.refetch()
                            }
                        >
                            Retry
                        </button>
                    </div>
                )}

                {result && !purchasesQuery.isError && (
                    <>
                        <div className="pr-table-wrapper">
                            <table className="pr-table">
                                <thead>
                                <tr>
                                    <th>Reference</th>
                                    <th>Warehouse</th>
                                    <th>Status</th>
                                    <th>Remaining units</th>
                                    <th>Actions</th>
                                </tr>
                                </thead>

                                <tbody>
                                {result.content.map(
                                    (purchase) => (
                                        <tr
                                            key={purchase.id}
                                            className={
                                                selectedPurchaseId ===
                                                purchase.id
                                                    ? "pr-selected"
                                                    : ""
                                            }
                                        >
                                            <td>
                                                <strong>
                                                    {purchase.reference}
                                                </strong>
                                            </td>

                                            <td>
                                                {getWarehouseName(
                                                    purchase.warehouseId
                                                )}
                                            </td>

                                            <td>
                                                <PurchaseOrderStatusBadge
                                                    status={purchase.status}
                                                />
                                            </td>

                                            <td>
                                                {purchase.items.reduce(
                                                    (sum, item) =>
                                                        sum +
                                                        item.remainingQuantity,
                                                    0
                                                )}
                                            </td>

                                            <td>
                                                <button
                                                    type="button"
                                                    disabled={
                                                        purchasesQuery
                                                            .isPlaceholderData
                                                    }
                                                    onClick={() =>
                                                        selectPurchase(
                                                            purchase.id
                                                        )
                                                    }
                                                >
                                                    Select
                                                </button>
                                            </td>
                                        </tr>
                                    )
                                )}
                                </tbody>
                            </table>
                        </div>

                        {result.empty && (
                            <div className="pr-empty">
                                No purchase orders found.
                            </div>
                        )}

                        <footer className="pr-footer">
                            <span>
                                {result.totalElements}
                                {" orders"}
                            </span>

                            <button
                                type="button"
                                disabled={
                                    page === 0 ||
                                    purchasesQuery
                                        .isPlaceholderData
                                }
                                onClick={() =>
                                    setPage(
                                        (previous) =>
                                            Math.max(
                                                0,
                                                previous - 1
                                            )
                                    )
                                }
                            >
                                Previous
                            </button>

                            <span>
                                Page{" "}
                                {result.totalPages
                                    ? page + 1
                                    : 0}
                                {" / "}
                                {result.totalPages}
                            </span>

                            <button
                                type="button"
                                disabled={
                                    page + 1 >=
                                    result.totalPages ||
                                    purchasesQuery
                                        .isPlaceholderData
                                }
                                onClick={() =>
                                    setPage(
                                        (previous) =>
                                            previous + 1
                                    )
                                }
                            >
                                Next
                            </button>
                        </footer>
                    </>
                )}
            </section>

            {selectedPurchaseId !== null &&
                purchaseQuery.isPending && (
                    <div className="pr-empty">
                        Loading selected purchase...
                    </div>
                )}

            {selectedPurchaseId !== null &&
                purchaseQuery.isError && (
                    <div className="pr-alert pr-alert-error">
                        {getCommercialErrorMessage(
                            purchaseQuery.error
                        )}

                        <button
                            type="button"
                            onClick={() =>
                                purchaseQuery.refetch()
                            }
                        >
                            Retry
                        </button>
                    </div>
                )}

            {selectedPurchase &&
                !purchaseQuery.isError && (
                    <>
                        <section className="pr-panel pr-selected-panel">
                            <header className="pr-header">
                                <div>
                                    <h2>
                                        {selectedPurchase.reference}
                                    </h2>

                                    <p>
                                        {getWarehouseName(
                                            selectedPurchase.warehouseId
                                        )}
                                    </p>
                                </div>

                                <PurchaseOrderStatusBadge
                                    status={selectedPurchase.status}
                                />
                            </header>

                            <ReceiptProgress
                                purchase={selectedPurchase}
                            />

                            <button
                                type="button"
                                className="pr-primary"
                                disabled={
                                    !canReceivePurchase(
                                        selectedPurchase
                                    ) ||
                                    purchaseQuery.isFetching
                                }
                                onClick={() =>
                                    setFormOpen(true)
                                }
                            >
                                Receive products
                            </button>

                            {!canReceivePurchase(
                                selectedPurchase
                            ) && (
                                <p className="pr-muted">
                                    This purchase order
                                    cannot currently be
                                    received.
                                </p>
                            )}
                        </section>

                        <PurchaseReceiptHistory
                            key={selectedPurchase.id}
                            purchaseId={selectedPurchase.id}
                        />
                    </>
                )}

            {formOpen && selectedPurchase && (
                <PurchaseReceiptForm
                    key={selectedPurchase.id}
                    purchase={selectedPurchase}
                    onSuccess={handleSuccess}
                    onClose={() =>
                        setFormOpen(false)
                    }
                />
            )}
        </section>
    );
}
