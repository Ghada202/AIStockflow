import {
    useEffect,
    useId,
    useRef,
} from "react";

import {
    usePayment,
    useInvoicePayment,
    getCommercialErrorMessage,
} from "../../../hooks/commercial";

import {
    formatPaymentMoney,
    formatPaymentDate,
} from "../utils/paymentCalculations";

import type {
    PaymentTarget,
} from "../utils/paymentCalculations";

import {
    PaymentMethodBadge,
} from "./PaymentMethodBadge";

interface Props {
    id: number;
    target: PaymentTarget;
    targetId: number;
    canManage: boolean;
    onClose: () => void;
}

export function PaymentDetails({
                                   id,
                                   target,
                                   targetId,
                                   canManage,
                                   onClose,
                               }: Props) {
    const titleId = useId();

    const dialogRef =
        useRef<HTMLDialogElement>(null);

    const invoiceQuery = useInvoicePayment(
        id,
        target === "INVOICE"
    );

    const managementQuery = usePayment(
        id,
        target === "PURCHASE" && canManage
    );

    const query =
        target === "INVOICE"
            ? invoiceQuery
            : managementQuery;

    const payment = query.data;

    const allowed =
        target === "INVOICE" || canManage;

    const matchesTarget =
        payment != null &&
        (
            target === "INVOICE"
                ? payment.invoiceId === targetId
                : "purchaseOrderId" in payment &&
                payment.purchaseOrderId === targetId
        );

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
            className="pay-modal"
            aria-labelledby={titleId}
            onCancel={(event) => {
                event.preventDefault();
                onClose();
            }}
        >
            <header className="pay-header">
                <h2 id={titleId}>
                    Payment details
                </h2>

                <button
                    type="button"
                    onClick={onClose}
                >
                    Close
                </button>
            </header>

            {!allowed ? (
                <p className="pay-error">
                    Access denied.
                </p>
            ) : (
                <>
                    {query.isPending && (
                        <p>Loading payment...</p>
                    )}

                    {query.isError && (
                        <p
                            className="pay-error"
                            role="alert"
                        >
                            {getCommercialErrorMessage(
                                query.error
                            )}
                        </p>
                    )}

                    {payment &&
                        !query.isError &&
                        !matchesTarget && (
                            <p
                                className="pay-error"
                                role="alert"
                            >
                                Payment does not belong
                                to this document.
                            </p>
                        )}

                    {payment &&
                        matchesTarget &&
                        !query.isError && (
                            <>
                                <div className="pay-remaining">
                                    <span>Recorded amount</span>

                                    <strong className="pay-success">
                                        {formatPaymentMoney(
                                            payment.amount
                                        )}
                                    </strong>
                                </div>

                                <dl className="pay-details">
                                    <dt>Payment ID</dt>
                                    <dd>#{payment.id}</dd>

                                    <dt>Document type</dt>
                                    <dd>
                                        {target === "INVOICE"
                                            ? "Customer invoice"
                                            : "Purchase order"}
                                    </dd>

                                    <dt>Document ID</dt>
                                    <dd>#{targetId}</dd>

                                    <dt>Payment method</dt>
                                    <dd>
                                        <PaymentMethodBadge
                                            method={
                                                payment.method
                                            }
                                        />
                                    </dd>

                                    <dt>Reference</dt>
                                    <dd>
                                        {
                                            payment.reference ||
                                            "—"
                                        }
                                    </dd>

                                    <dt>Recorded at</dt>
                                    <dd>
                                        {formatPaymentDate(
                                            payment.paidAt
                                        )}
                                    </dd>

                                    <dt>Recorded by</dt>
                                    <dd>
                                        User #
                                        {payment.recordedById}
                                    </dd>
                                </dl>
                            </>
                        )}
                </>
            )}
        </dialog>
    );
}