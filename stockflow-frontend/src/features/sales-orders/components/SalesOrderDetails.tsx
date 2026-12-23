import {
    useEffect,
    useRef,
    useId,
} from "react";

import {
    useSalesOrder,
    getCommercialErrorMessage,
} from "../../../hooks/commercial";

import {
    SalesOrderStatusBadge,
} from "./SalesOrderStatusBadge";

import {
    SalesOrderTotals,
} from "./SalesOrderTotals";

import {
    SalesOrderFinancialDetails,
} from "./SalesOrderFinancialDetails";

import {
    formatSalesMoney,
} from "../utils/salesValidation";

interface Props {
    id: number;
    canManage: boolean;

    onClose: () => void;
    onInvoice?: (id: number) => void;
}

export function SalesOrderDetails({
                                      id,
                                      canManage,
                                      onClose,
                                      onInvoice,
                                  }: Props) {
    const titleId = useId();

    const dialogRef =
        useRef<HTMLDialogElement>(null);

    const query = useSalesOrder(id);

    const sale = query.data;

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
            className="so-modal"
            aria-labelledby={titleId}
            onCancel={(event) => {
                event.preventDefault();
                onClose();
            }}
        >
            <header className="so-header">
                <h2 id={titleId}>
                    Sales order details
                </h2>

                <button
                    type="button"
                    onClick={onClose}
                >
                    Close
                </button>
            </header>

            {query.isPending && (
                <div className="so-empty">
                    Loading sales order...
                </div>
            )}

            {query.isError && (
                <div className="so-empty">
                    <p className="so-error">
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

            {sale && !query.isError && (
                <>
                    <section className="so-detail-info">
                        <h3>{sale.reference}</h3>

                        <SalesOrderStatusBadge
                            status={sale.status}
                        />

                        <p>
                            Customer #{sale.customerId}
                        </p>

                        <p>
                            Warehouse #{sale.warehouseId}
                        </p>

                        <p>
                            Created by #{sale.createdById}
                        </p>

                        <p>
                            Created:{" "}
                            {new Date(
                                sale.createdAt
                            ).toLocaleString()}
                        </p>

                        {sale.confirmedAt && (
                            <p>
                                Confirmed:{" "}
                                {new Date(
                                    sale.confirmedAt
                                ).toLocaleString()}
                            </p>
                        )}

                        {sale.cancelledAt && (
                            <p>
                                Cancelled:{" "}
                                {new Date(
                                    sale.cancelledAt
                                ).toLocaleString()}
                            </p>
                        )}
                    </section>

                    <div className="so-table-wrapper">
                        <table className="so-table">
                            <thead>
                            <tr>
                                <th>Product</th>
                                <th>Quantity</th>
                                <th>Unit price</th>
                                <th>Discount</th>
                                <th>VAT</th>
                                <th>Total TTC</th>
                            </tr>
                            </thead>

                            <tbody>
                            {sale.items.map((item) => (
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
                                        {formatSalesMoney(
                                            item.unitPrice
                                        )}
                                    </td>

                                    <td>
                                        {item.discountRate}
                                    </td>

                                    <td>
                                        {item.taxRate}
                                    </td>

                                    <td>
                                        {formatSalesMoney(
                                            item.lineTtc
                                        )}
                                    </td>
                                </tr>
                            ))}
                            </tbody>
                        </table>
                    </div>

                    <SalesOrderTotals totals={sale} />

                    {sale.invoiceId != null && (
                        <section className="so-invoice">
                            <strong>
                                Invoice #{sale.invoiceId}
                            </strong>

                            {onInvoice && (
                                <button
                                    type="button"
                                    className="so-primary"
                                    onClick={() =>
                                        onInvoice(
                                            sale.invoiceId!
                                        )
                                    }
                                >
                                    View invoice
                                </button>
                            )}
                        </section>
                    )}

                    {canManage && (
                        <SalesOrderFinancialDetails
                            saleId={sale.id}
                            canManage={canManage}
                        />
                    )}
                </>
            )}
        </dialog>
    );
}