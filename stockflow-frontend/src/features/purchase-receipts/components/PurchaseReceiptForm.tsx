import {
    useEffect,
    useRef,
    useState,
    useId,
} from "react";

import type {
    FormEvent,
} from "react";

import type {
    PurchaseOrderSummaryResponse,
    PurchaseReceiptRequest,
    PurchaseReceiptResponse,
} from "../../../types/commercial";

import {
    useReceivePurchase,
    getCommercialErrorMessage,
    getCommercialErrorStatus,
} from "../../../hooks/commercial";

import {
    canReceivePurchase,
    createEmptyQuantities,
    createFullQuantities,
    validateReceipt,
    buildReceiptRequest,
} from "../utils/receiptValidation";

import type {
    ReceiptQuantities,
    ReceiptFormErrors,
} from "../utils/receiptValidation";

import {
    ReceiptProgress,
} from "./ReceiptProgress";

import {
    ReceiptItems,
} from "./ReceiptItems";

interface Props {
    purchase: PurchaseOrderSummaryResponse;

    onSuccess: (
        receipt: PurchaseReceiptResponse
    ) => void;

    onClose: () => void;
}

interface PendingReceipt {
    purchaseId: number;
    request: PurchaseReceiptRequest;
}

export function PurchaseReceiptForm({
                                        purchase,
                                        onSuccess,
                                        onClose,
                                    }: Props) {
    const titleId = useId();

    const dialogRef =
        useRef<HTMLDialogElement>(null);

    const submittingRef = useRef(false);

    const [quantities, setQuantities] =
        useState<ReceiptQuantities>(
            () => createEmptyQuantities(purchase)
        );

    const [errors, setErrors] =
        useState<ReceiptFormErrors>({});

    const [serverError, setServerError] =
        useState("");

    const [pending, setPending] =
        useState<PendingReceipt | null>(null);

    const [uncertain, setUncertain] =
        useState(false);

    const receiveMutation =
        useReceivePurchase();

    const busy = receiveMutation.isPending;

    const locked = busy || uncertain;

    const totalToReceive = Object.values(
        quantities
    ).reduce(
        (sum, quantity) => sum + quantity,
        0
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

    function updateQuantity(
        itemId: number,
        quantity: number
    ) {
        if (locked) return;

        setQuantities((previous) => ({
            ...previous,
            [itemId]: quantity,
        }));

        setErrors({});
        setServerError("");
    }

    function receiveAll() {
        if (locked) return;

        setQuantities(
            createFullQuantities(purchase)
        );

        setErrors({});
        setServerError("");
    }

    function resetQuantities() {
        if (locked) return;

        setQuantities(
            createEmptyQuantities(purchase)
        );

        setErrors({});
        setServerError("");
    }

    async function sendReceipt(
        operation: PendingReceipt
    ) {
        if (submittingRef.current) return;

        submittingRef.current = true;

        setServerError("");

        try {
            const receipt =
                await receiveMutation.mutateAsync(
                    operation
                );

            setPending(null);
            setUncertain(false);

            onSuccess(receipt);

        } catch (error) {
            const status =
                getCommercialErrorStatus(error);

            setServerError(
                getCommercialErrorMessage(error)
            );

            const ambiguousFailure =
                status === undefined ||
                status >= 500 ||
                status === 408 ||
                status === 429;

            if (ambiguousFailure || uncertain) {
                setUncertain(true);
            } else {
                setPending(null);
                setUncertain(false);
            }

        } finally {
            submittingRef.current = false;
        }
    }

    async function handleSubmit(
        event: FormEvent<HTMLFormElement>
    ) {
        event.preventDefault();

        if (
            submittingRef.current ||
            busy ||
            uncertain
        ) {
            return;
        }

        const validation =
            validateReceipt(
                purchase,
                quantities
            );

        setErrors(validation);

        if (Object.keys(validation).length > 0) {
            return;
        }

        if (
            !window.confirm(
                `Receive ${totalToReceive} units? This operation will update warehouse stock.`
            )
        ) {
            return;
        }

        if (!globalThis.crypto?.randomUUID) {
            setServerError(
                "A secure browser context is required."
            );

            return;
        }

        const operation: PendingReceipt = {
            purchaseId: purchase.id,

            request: buildReceiptRequest(
                purchase,
                quantities,
                crypto.randomUUID()
            ),
        };

        setPending(operation);

        await sendReceipt(operation);
    }

    function handleClose() {
        if (
            busy ||
            uncertain ||
            submittingRef.current
        ) {
            return;
        }

        onClose();
    }

    return (
        <dialog
            ref={dialogRef}
            className="pr-modal"
            aria-labelledby={titleId}
            onCancel={(event) => {
                event.preventDefault();
                handleClose();
            }}
        >
            <header className="pr-header">
                <div>
                    <h2 id={titleId}>
                        Receive purchase order
                    </h2>

                    <p>
                        {purchase.reference}
                        {" · "}
                        Warehouse #{purchase.warehouseId}
                    </p>
                </div>

                <button
                    type="button"
                    disabled={locked}
                    onClick={handleClose}
                >
                    Close
                </button>
            </header>

            <ReceiptProgress
                purchase={purchase}
            />

            <form
                onSubmit={handleSubmit}
                noValidate
            >
                {serverError && (
                    <div
                        className="pr-alert pr-alert-error"
                        role="alert"
                    >
                        {serverError}
                    </div>
                )}

                {uncertain && (
                    <div
                        className="pr-alert pr-alert-warning"
                        role="alert"
                    >
                        The operation may already have
                        been processed by the server.

                        Retry the same request without
                        changing quantities.

                        <button
                            type="button"
                            disabled={busy || !pending}
                            onClick={() => {
                                if (pending) {
                                    void sendReceipt(pending);
                                }
                            }}
                        >
                            Retry same reception
                        </button>
                    </div>
                )}

                {errors.purchase && (
                    <p className="pr-error">
                        {errors.purchase}
                    </p>
                )}

                {errors.items && (
                    <p className="pr-error">
                        {errors.items}
                    </p>
                )}

                <div className="pr-actions">
                    <button
                        type="button"
                        disabled={locked}
                        onClick={receiveAll}
                    >
                        Receive all remaining
                    </button>

                    <button
                        type="button"
                        disabled={locked}
                        onClick={resetQuantities}
                    >
                        Reset quantities
                    </button>
                </div>

                <ReceiptItems
                    purchase={purchase}
                    quantities={quantities}
                    errors={errors}
                    disabled={locked}
                    onChange={updateQuantity}
                />

                <div className="pr-receipt-total">
                    <span>
                        Total units to receive
                    </span>

                    <strong>
                        {totalToReceive}
                    </strong>
                </div>

                <footer className="pr-footer">
                    <button
                        type="button"
                        disabled={locked}
                        onClick={handleClose}
                    >
                        Cancel
                    </button>

                    <button
                        type="submit"
                        className="pr-primary"
                        disabled={
                            locked ||
                            totalToReceive <= 0 ||
                            !canReceivePurchase(purchase)
                        }
                    >
                        {busy
                            ? "Processing..."
                            : "Confirm reception"}
                    </button>
                </footer>
            </form>
        </dialog>
    );
}