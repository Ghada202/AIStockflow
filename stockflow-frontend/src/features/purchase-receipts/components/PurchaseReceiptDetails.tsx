import {
    useEffect,
    useRef,
    useId,
} from "react";

import {
    usePurchaseReceipt,
    getCommercialErrorMessage,
} from "../../../hooks/commercial";

interface Props {
    id: number;
    onClose: () => void;
}

export function PurchaseReceiptDetails({
                                           id,
                                           onClose,
                                       }: Props) {
    const titleId = useId();

    const dialogRef =
        useRef<HTMLDialogElement>(null);

    const query =
        usePurchaseReceipt(id);

    const receipt = query.data;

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
            className="pr-modal"
            aria-labelledby={titleId}
            onCancel={(event) => {
                event.preventDefault();
                onClose();
            }}
        >
            <header className="pr-header">
                <h2 id={titleId}>
                    Purchase receipt details
                </h2>

                <button
                    type="button"
                    onClick={onClose}
                >
                    Close
                </button>
            </header>

            {query.isPending && (
                <div className="pr-empty">
                    Loading receipt...
                </div>
            )}

            {query.isError && (
                <div className="pr-empty">
                    <p className="pr-error">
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

            {receipt && !query.isError && (
                <>
                    <div className="pr-detail-info">
                        <h3>
                            {receipt.reference}
                        </h3>

                        <span className="pr-received-badge">
                            Recorded
                        </span>

                        <p>
                            Purchase order #
                            {receipt.purchaseOrderId}
                        </p>

                        <p>
                            Warehouse #
                            {receipt.warehouseId}
                        </p>

                        <p>
                            Received by #
                            {receipt.receivedById}
                        </p>

                        <p>
                            Received at:{" "}
                            {new Date(
                                receipt.receivedAt
                            ).toLocaleString()}
                        </p>
                    </div>

                    <div className="pr-table-wrapper">
                        <table className="pr-table">
                            <thead>
                            <tr>
                                <th>Product</th>
                                <th>SKU</th>
                                <th>Quantity received</th>
                            </tr>
                            </thead>

                            <tbody>
                            {receipt.items.map(
                                (item) => (
                                    <tr key={item.id}>
                                        <td>
                                            {item.productName}
                                        </td>

                                        <td>
                                            {item.productSku}
                                        </td>

                                        <td>
                                            {item.quantity}
                                        </td>
                                    </tr>
                                )
                            )}
                            </tbody>
                        </table>
                    </div>

                    <div className="pr-receipt-total">
                        <span>Total received units</span>

                        <strong>
                            {receipt.items.reduce(
                                (sum, item) =>
                                    sum + item.quantity,
                                0
                            )}
                        </strong>
                    </div>
                </>
            )}
        </dialog>
    );
}