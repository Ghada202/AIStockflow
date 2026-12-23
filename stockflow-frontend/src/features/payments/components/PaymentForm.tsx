import {
    useEffect,
    useId,
    useRef,
    useState,
} from "react";

import {
    PaymentMethod,
} from "../../../types/commercial";

import {
    getCommercialErrorMessage,
} from "../../../hooks/commercial";

import {
    PAYMENT_METHODS,
    PAYMENT_METHOD_LABELS,
    formatPaymentMoney,
    parsePaymentAmount,
    validatePaymentAmount,
} from "../utils/paymentCalculations";

import type {
    PaymentTarget,
} from "../utils/paymentCalculations";

import {
    loadPendingPayment,
    savePendingPayment,
    clearPendingPayment,
    createPaymentRequestKey,
} from "../utils/paymentRequestStorage";

import type {
    PaymentPayload,
    PendingPayment,
} from "../utils/paymentRequestStorage";

interface Props {
    scope: string;
    target: PaymentTarget;
    targetId: number;
    documentReference: string;
    remaining: number;

    onSubmit: (
        request: PaymentPayload
    ) => Promise<void>;

    onClose: () => void;
}

export function PaymentForm({
                                scope,
                                target,
                                targetId,
                                documentReference,
                                remaining,
                                onSubmit,
                                onClose,
                            }: Props) {
    const titleId = useId();

    const dialogRef =
        useRef<HTMLDialogElement>(null);

    const lock = useRef(false);

    const [amount, setAmount] =
        useState("");

    const [method, setMethod] =
        useState<PaymentMethod>("CASH");

    const [reference, setReference] =
        useState("");

    const [error, setError] =
        useState("");

    const [submitting, setSubmitting] =
        useState(false);

    const [ready, setReady] =
        useState(false);

    const [pending, setPending] =
        useState<PendingPayment | null>(null);

    const [recorded, setRecorded] =
        useState(false);

    useEffect(() => {
        const dialog = dialogRef.current;

        if (dialog && !dialog.open) {
            dialog.showModal();
        }

        try {
            const saved = loadPendingPayment(
                scope,
                target,
                targetId
            );

            if (saved) {
                setPending(saved);

                setAmount(
                    saved.request.amount.toFixed(3)
                );

                setMethod(saved.request.method);

                setReference(
                    saved.request.reference ?? ""
                );
            }

            setReady(true);

        } catch (error) {
            setError(
                getCommercialErrorMessage(error)
            );
        }

        return () => {
            if (dialog?.open) {
                dialog.close();
            }
        };
    }, [scope, target, targetId]);

    const fieldsLocked =
        !ready ||
        submitting ||
        pending !== null ||
        recorded;

    function handleClose() {
        if (!lock.current) {
            onClose();
        }
    }

    async function handleSubmit() {
        if (
            lock.current ||
            !ready ||
            recorded
        ) {
            return;
        }

        setError("");

        let operation = pending;

        if (!operation) {
            const validation =
                validatePaymentAmount(
                    amount,
                    remaining
                );

            if (validation) {
                setError(validation);
                return;
            }

            const parsedAmount =
                parsePaymentAmount(amount);

            if (parsedAmount === null) {
                return;
            }

            if (reference.trim().length > 100) {
                setError(
                    "Reference cannot exceed 100 characters."
                );

                return;
            }

            if (
                !window.confirm(
                    `Record ${formatPaymentMoney(parsedAmount)} ` +
                    `for ${documentReference}?`
                )
            ) {
                return;
            }

            try {
                operation = {
                    target,
                    targetId,

                    request: {
                        requestKey:
                            createPaymentRequestKey(),

                        amount: parsedAmount,
                        method,

                        reference:
                            reference.trim() || null,
                    },
                };

                savePendingPayment(
                    scope,
                    operation
                );

                setPending(operation);

            } catch (error) {
                setError(
                    getCommercialErrorMessage(error)
                );

                return;
            }
        }

        lock.current = true;

        setSubmitting(true);

        try {
            await onSubmit(operation.request);

            setRecorded(true);

            try {
                clearPendingPayment(
                    scope,
                    target,
                    targetId
                );

                setPending(null);

            } catch {
                setError(
                    "Payment recorded successfully, " +
                    "but local pending data could not be cleared."
                );

                return;
            }

            onClose();

        } catch (error) {
            setError(
                getCommercialErrorMessage(error)
            );

            // Keep the original key and payload.
            // The server may already have committed
            // the payment before a network failure.

        } finally {
            lock.current = false;

            setSubmitting(false);
        }
    }

    return (
        <dialog
            ref={dialogRef}
            className="pay-modal"
            aria-labelledby={titleId}
            onCancel={(event) => {
                event.preventDefault();
                handleClose();
            }}
        >
            <header className="pay-header">
                <div>
                    <h2 id={titleId}>
                        {target === "INVOICE"
                            ? "Record customer payment"
                            : "Record supplier payment"}
                    </h2>

                    <p>{documentReference}</p>
                </div>

                <button
                    type="button"
                    disabled={submitting}
                    onClick={handleClose}
                >
                    Close
                </button>
            </header>

            <div className="pay-remaining">
                <span>Remaining balance</span>

                <strong>
                    {formatPaymentMoney(remaining)}
                </strong>
            </div>

            {pending && !recorded && (
                <div
                    className="pay-alert pay-alert-warning"
                    role="status"
                >
                    A payment request is pending.

                    Retry the original request to avoid
                    recording the same payment twice.
                    Its amount and method cannot be changed.
                </div>
            )}

            {recorded && (
                <div
                    className="pay-alert pay-alert-success"
                    role="status"
                >
                    Payment recorded successfully.
                </div>
            )}

            {error && (
                <div
                    className="pay-alert pay-alert-error"
                    role="alert"
                >
                    {error}
                </div>
            )}

            <form
                className="pay-form"
                onSubmit={(event) => {
                    event.preventDefault();
                    void handleSubmit();
                }}
                noValidate
            >
                <label className="pay-field">
                    <span>Payment amount (TND) *</span>

                    <input
                        type="text"
                        inputMode="decimal"
                        maxLength={20}
                        placeholder="0.000"
                        value={amount}
                        disabled={fieldsLocked}
                        onChange={(event) =>
                            setAmount(event.target.value)
                        }
                    />
                </label>

                <button
                    type="button"
                    disabled={
                        fieldsLocked ||
                        remaining <= 0
                    }
                    onClick={() =>
                        setAmount(
                            remaining.toFixed(3)
                        )
                    }
                >
                    Pay full remaining balance
                </button>

                <label className="pay-field">
                    <span>Payment method *</span>

                    <select
                        value={method}
                        disabled={fieldsLocked}
                        onChange={(event) =>
                            setMethod(
                                event.target.value as PaymentMethod
                            )
                        }
                    >
                        {PAYMENT_METHODS.map(
                            (value) => (
                                <option
                                    key={value}
                                    value={value}
                                >
                                    {
                                        PAYMENT_METHOD_LABELS[
                                            value
                                            ]
                                    }
                                </option>
                            )
                        )}
                    </select>
                </label>

                <label className="pay-field">
                    <span>Payment reference</span>

                    <input
                        type="text"
                        maxLength={100}
                        placeholder="Transaction or cheque reference"
                        value={reference}
                        disabled={fieldsLocked}
                        onChange={(event) =>
                            setReference(
                                event.target.value
                            )
                        }
                    />
                </label>

                <p className="pay-muted">
                    This operation records a payment.
                    It does not transfer money online.
                </p>

                <footer className="pay-footer">
                    <button
                        type="button"
                        disabled={submitting}
                        onClick={handleClose}
                    >
                        {pending
                            ? "Close"
                            : "Cancel"}
                    </button>

                    <button
                        type="submit"
                        className="pay-primary"
                        disabled={
                            !ready ||
                            submitting ||
                            recorded ||
                            (
                                !pending &&
                                remaining <= 0
                            )
                        }
                    >
                        {submitting
                            ? "Recording..."
                            : pending
                                ? "Retry payment"
                                : "Record payment"}
                    </button>
                </footer>
            </form>
        </dialog>
    );
}