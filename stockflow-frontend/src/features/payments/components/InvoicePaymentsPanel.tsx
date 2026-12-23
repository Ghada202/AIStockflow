import {
    useState,
} from "react";

import {
    useInvoice,
    useInvoicePayments,
    usePayInvoice,
    getCommercialErrorMessage,
} from "../../../hooks/commercial";

import {
    parseCustomerSnapshot,
} from "../../invoices";

import {
    PaymentBalance,
} from "./PaymentBalance";

import {
    PaymentForm,
} from "./PaymentForm";

import {
    PaymentHistory,
} from "./PaymentHistory";

import {
    PaymentDetails,
} from "./PaymentDetails";

import {
    loadPendingPayment,
} from "../utils/paymentRequestStorage";

interface Props {
    invoiceId: number;
    scope: string;
    canManage: boolean;
}

export function InvoicePaymentsPanel({
                                         invoiceId,
                                         scope,
                                         canManage,
                                     }: Props) {
    const invoiceQuery =
        useInvoice(invoiceId);

    const historyQuery =
        useInvoicePayments(invoiceId);

    const mutation =
        usePayInvoice();

    const [formOpen, setFormOpen] =
        useState(false);

    const [paymentId, setPaymentId] =
        useState<number | null>(null);

    const [success, setSuccess] =
        useState("");

    const invoice = invoiceQuery.data;

    const history = historyQuery.data;

    let hasPending = false;

    let storageError = "";

    try {
        hasPending =
            loadPendingPayment(
                scope,
                "INVOICE",
                invoiceId
            ) !== null;

    } catch (error) {
        storageError =
            getCommercialErrorMessage(error);
    }

    const refreshing =
        invoiceQuery.isFetching ||
        historyQuery.isFetching;

    if (
        invoiceQuery.isPending ||
        historyQuery.isPending
    ) {
        return (
            <div className="pay-empty">
                Loading invoice payments...
            </div>
        );
    }

    if (
        invoiceQuery.isError ||
        historyQuery.isError
    ) {
        return (
            <div className="pay-panel">
                <p
                    className="pay-error"
                    role="alert"
                >
                    {getCommercialErrorMessage(
                        invoiceQuery.isError
                            ? invoiceQuery.error
                            : historyQuery.error
                    )}
                </p>

                <button
                    type="button"
                    onClick={() => {
                        void invoiceQuery.refetch();
                        void historyQuery.refetch();
                    }}
                >
                    Retry
                </button>
            </div>
        );
    }

    if (!invoice || !history) {
        return null;
    }

    const customer =
        parseCustomerSnapshot(
            invoice.customerSnapshot
        );

    return (
        <section className="pay-document">
            <header className="pay-header">
                <div>
                    <h2>
                        {invoice.invoiceNumber}
                    </h2>

                    <p>
                        Customer:{" "}
                        {
                            customer?.name ??
                            "Unavailable"
                        }
                    </p>
                </div>

                <button
                    type="button"
                    disabled={refreshing}
                    onClick={() => {
                        void invoiceQuery.refetch();
                        void historyQuery.refetch();
                    }}
                >
                    Refresh
                </button>
            </header>

            <PaymentBalance
                balance={{
                    total: invoice.totalTtc,
                    paid: invoice.paidAmount,
                    remaining:
                    invoice.remainingAmount,
                    status: invoice.paymentStatus,
                }}
            />

            {success && (
                <div
                    className="pay-alert pay-alert-success"
                    role="status"
                >
                    {success}
                </div>
            )}

            {storageError && (
                <p
                    className="pay-error"
                    role="alert"
                >
                    {storageError}
                </p>
            )}

            <div className="pay-actions">
                {(invoice.remainingAmount > 0 ||
                    hasPending) && (
                    <button
                        type="button"
                        className="pay-primary"
                        disabled={
                            refreshing ||
                            mutation.isPending ||
                            Boolean(storageError)
                        }
                        onClick={() => {
                            setSuccess("");
                            setFormOpen(true);
                        }}
                    >
                        {hasPending
                            ? "Resume pending payment"
                            : "Record payment"}
                    </button>
                )}
            </div>

            <PaymentHistory
                payments={history}
                onView={setPaymentId}
            />

            {formOpen && (
                <PaymentForm
                    key={`invoice-${invoiceId}`}
                    scope={scope}
                    target="INVOICE"
                    targetId={invoiceId}
                    documentReference={
                        invoice.invoiceNumber
                    }
                    remaining={
                        invoice.remainingAmount
                    }
                    onSubmit={async (request) => {
                        await mutation.mutateAsync({
                            invoiceId,
                            request,
                        });

                        setSuccess(
                            "Customer payment recorded successfully."
                        );
                    }}
                    onClose={() =>
                        setFormOpen(false)
                    }
                />
            )}

            {paymentId !== null && (
                <PaymentDetails
                    key={paymentId}
                    id={paymentId}
                    target="INVOICE"
                    targetId={invoiceId}
                    canManage={canManage}
                    onClose={() =>
                        setPaymentId(null)
                    }
                />
            )}
        </section>
    );
}