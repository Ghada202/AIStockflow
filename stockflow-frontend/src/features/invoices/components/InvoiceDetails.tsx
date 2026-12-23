import {
    useEffect,
    useRef,
    useId,
} from "react";

import {
    useInvoice,
    getCommercialErrorMessage,
} from "../../../hooks/commercial";

import {
    InvoiceParties,
} from "./InvoiceParties";

import {
    InvoiceItems,
} from "./InvoiceItems";

import {
    InvoiceTotals,
} from "./InvoiceTotals";

import {
    InvoiceStatusBadge,
} from "./InvoiceStatusBadge";

import {
    InvoicePdfButton,
} from "./InvoicePdfButton";

import {
    formatInvoiceDate,
} from "../utils/invoiceUtils";

interface Props {
    id: number;
    onClose: () => void;

    onPayment?: (id: number) => void;
    onSale?: (id: number) => void;
}

export function InvoiceDetails({
                                   id,
                                   onClose,
                                   onPayment,
                                   onSale,
                               }: Props) {
    const titleId = useId();

    const dialogRef =
        useRef<HTMLDialogElement>(null);

    const query = useInvoice(id);

    const invoice = query.data;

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
            className="inv-modal"
            aria-labelledby={titleId}
            onCancel={(event) => {
                event.preventDefault();
                onClose();
            }}
        >
            <header className="inv-header">
                <h2 id={titleId}>
                    Invoice details
                </h2>

                <button
                    type="button"
                    onClick={onClose}
                >
                    Close
                </button>
            </header>

            {query.isPending && (
                <div className="inv-empty">
                    Loading invoice...
                </div>
            )}

            {query.isError && (
                <div className="inv-empty">
                    <p
                        className="inv-error"
                        role="alert"
                    >
                        {getCommercialErrorMessage(
                            query.error
                        )}
                    </p>

                    <button
                        type="button"
                        onClick={() =>
                            query.refetch()
                        }
                    >
                        Retry
                    </button>
                </div>
            )}

            {invoice && !query.isError && (
                <>
                    <section className="inv-document-header">
                        <div>
                            <span className="inv-muted">
                                INVOICE
                            </span>

                            <h2>
                                {invoice.invoiceNumber}
                            </h2>

                            <p>
                                Issued:{" "}
                                {formatInvoiceDate(
                                    invoice.issuedAt
                                )}
                            </p>

                            <p>
                                Sales order #
                                {invoice.salesOrderId}
                            </p>

                            <p>
                                Issued by user #
                                {invoice.issuedById}
                            </p>
                        </div>

                        <InvoiceStatusBadge
                            status={
                                invoice.paymentStatus
                            }
                        />
                    </section>

                    <InvoiceParties
                        invoice={invoice}
                    />

                    <InvoiceItems
                        items={invoice.items}
                    />

                    <InvoiceTotals
                        invoice={invoice}
                    />

                    <footer className="inv-footer">
                        {onSale && (
                            <button
                                type="button"
                                onClick={() =>
                                    onSale(
                                        invoice.salesOrderId
                                    )
                                }
                            >
                                View sales order
                            </button>
                        )}

                        {onPayment &&
                            invoice.remainingAmount > 0 && (
                                <button
                                    type="button"
                                    className="inv-pay"
                                    disabled={
                                        query.isFetching
                                    }
                                    onClick={() =>
                                        onPayment(invoice.id)
                                    }
                                >
                                    Record payment
                                </button>
                            )}

                        <InvoicePdfButton
                            invoiceId={invoice.id}
                        />
                    </footer>
                </>
            )}
        </dialog>
    );
}