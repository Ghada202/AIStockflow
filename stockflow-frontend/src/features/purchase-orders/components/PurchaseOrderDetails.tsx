import {
    useEffect,
    useRef,
    useId,
} from "react";

import {
    usePurchaseOrder,
    usePurchaseOrderSummary,
    getCommercialErrorMessage,
} from "../../../hooks/commercial";

import {
    PurchaseOrderStatusBadge,
} from "./PurchaseOrderStatusBadge";

import {
    PurchaseOrderTotals,
} from "./PurchaseOrderTotals";

import {
    formatTnd,
} from "../utils/purchaseCalculations";

interface Props {
    id: number;
    canManage: boolean;
    onClose: () => void;
}

export function PurchaseOrderDetails({
                                         id,
                                         canManage,
                                         onClose,
                                     }: Props) {
    const titleId = useId();

    const dialogRef =
        useRef<HTMLDialogElement>(null);

    const detailedQuery =
        usePurchaseOrder(id, canManage);

    const summaryQuery =
        usePurchaseOrderSummary(id, !canManage);

    const query = canManage
        ? detailedQuery
        : summaryQuery;

    const purchase = canManage
        ? detailedQuery.data
        : summaryQuery.data;

    const financialPurchase = canManage
        ? detailedQuery.data
        : undefined;

    useEffect(() => {
        const dialog = dialogRef.current;

        if (dialog && !dialog.open) {
            dialog.showModal();
        }

        return () => {
            if (dialog?.open) {
                dialog.close();
            }
        };
    }, []);

    return (
        <dialog
            ref={dialogRef}
            className="po-modal"
            aria-labelledby={titleId}
            onCancel={(event) => {
                event.preventDefault();
                onClose();
            }}
        >
            <header className="po-header">
                <h2 id={titleId}>
                    Purchase order details
                </h2>

                <button
                    type="button"
                    onClick={onClose}
                >
                    Close
                </button>
            </header>

            {query.isPending && (
                <div className="po-empty">
                    Loading purchase order...
                </div>
            )}

            {query.isError && (
                <div className="po-empty">
                    <p
                        className="po-error"
                        role="alert"
                    >
                        {getCommercialErrorMessage(
                            query.error
                        )}
                    </p>

                    <button
                        type="button"
                        onClick={() => query.refetch()}
                    >
                        Retry
                    </button>
                </div>
            )}

            {purchase && !query.isError && (
                <>
                    <div className="po-detail-info">
                        <h3>
                            {purchase.reference}
                        </h3>

                        <PurchaseOrderStatusBadge
                            status={purchase.status}
                        />

                        <p>
                            Created:{" "}
                            {new Date(
                                purchase.createdAt
                            ).toLocaleString()}
                        </p>

                        <p>
                            Supplier #{purchase.supplierId}
                        </p>

                        <p>
                            Warehouse #{purchase.warehouseId}
                        </p>
                    </div>

                    <div className="po-table-wrapper">
                        <table className="po-table">
                            <thead>
                            <tr>
                                <th>Product</th>
                                <th>Ordered</th>
                                <th>Received</th>
                                <th>Remaining</th>

                                {canManage && (
                                    <th>Total TTC</th>
                                )}
                            </tr>
                            </thead>

                            <tbody>
                            {purchase.items.map((item) => {
                                const financialItem =
                                    financialPurchase?.items.find(
                                        (entry) =>
                                            entry.id === item.id
                                    );

                                return (
                                    <tr key={item.id}>
                                        <td>
                                            {item.productName}

                                            <small>
                                                {item.productSku}
                                            </small>
                                        </td>

                                        <td>
                                            {item.quantity}
                                        </td>

                                        <td>
                                            {item.receivedQuantity}
                                        </td>

                                        <td>
                                            {item.remainingQuantity}
                                        </td>

                                        {canManage && (
                                            <td>
                                                {financialItem
                                                    ? formatTnd(
                                                        financialItem.lineTtc
                                                    )
                                                    : "—"}
                                            </td>
                                        )}
                                    </tr>
                                );
                            })}
                            </tbody>
                        </table>
                    </div>

                    {financialPurchase && (
                        <PurchaseOrderTotals
                            totals={financialPurchase}
                        />
                    )}
                </>
            )}
        </dialog>
    );
}