import { useState } from "react";

import {
    usePurchaseOrder,
    usePurchasePayments,
    usePayPurchase,
    getCommercialErrorMessage,
} from "../../../hooks/commercial";

import {
    calculatePaymentBalance,
} from "../utils/paymentCalculations";

import type {
    PaymentBalanceData,
} from "../utils/paymentCalculations";

import {
    loadPendingPayment,
} from "../utils/paymentRequestStorage";

import { PaymentBalance } from "./PaymentBalance";
import { PaymentForm } from "./PaymentForm";
import { PaymentHistory } from "./PaymentHistory";
import { PaymentDetails } from "./PaymentDetails";

interface Props {
    purchaseId: number;
    scope: string;
    canManage: boolean;
}

export function PurchasePaymentsPanel({
                                          purchaseId,
                                          scope,
                                          canManage,
                                      }: Props) {
    const purchaseQuery = usePurchaseOrder(
        purchaseId,
        canManage
    );

    const historyQuery = usePurchasePayments(
        purchaseId,
        canManage
    );

    const mutation = usePayPurchase();

    const [formOpen, setFormOpen] =
        useState(false);

    const [paymentId, setPaymentId] =
        useState<number | null>(null);

    const [success, setSuccess] =
        useState("");

    if (!canManage) {
        return (
            <div className="pay-empty">
                Supplier payments are restricted
                to administrators and managers.
            </div>
        );
    }

    if (
        purchaseQuery.isPending ||
        historyQuery.isPending
    ) {
        return (
            <div className="pay-empty">
                Loading supplier payments...
            </div>
        );
    }

    if (
        purchaseQuery.isError ||
        historyQuery.isError
    ) {
        return (
            <div className="pay-panel">
                <p
                    className="pay-error"
                    role="alert"
                >
                    {getCommercialErrorMessage(
                        purchaseQuery.isError
                            ? purchaseQuery.error
                            : historyQuery.error
                    )}
                </p>

                <button
                    type="button"
                    onClick={() => {
                        void purchaseQuery.refetch();
                        void historyQuery.refetch();
                    }}
                >
                    Retry
                </button>
            </div>
        );
    }

    const purchase = purchaseQuery.data;
    const history = historyQuery.data;

    if (!purchase || !history) {
        return null;
    }

    let balance: PaymentBalanceData;

    try {
        balance = calculatePaymentBalance(
            purchase.totalTtc,
            history
        );
    } catch (error) {
        return (
            <div
                className="pay-alert pay-alert-error"
                role="alert"
            >
                {getCommercialErrorMessage(error)}
            </div>
        );
    }

    let hasPending = false;
    let storageError = "";

    try {
        hasPending =
            loadPendingPayment(
                scope,
                "PURCHASE",
                purchaseId
            ) !== null;
    } catch (error) {
        storageError =
            getCommercialErrorMessage(error);
    }

    const eligibleStatus =
        purchase.status === "CONFIRMED" ||
        purchase.status === "PARTIALLY_RECEIVED" ||
        purchase.status === "RECEIVED";

    const canStartPayment =
        eligibleStatus &&
        balance.remaining > 0;

    const refreshing =
        purchaseQuery.isFetching ||
        historyQuery.isFetching;

    return (
        <section className="pay-document">
            <header className="pay-header">
                <div>
                    <h2>{purchase.reference}</h2>

                    <p>
                        Supplier #{purchase.supplierId}
                    </p>

                    <p>
                        Warehouse #{purchase.warehouseId}
                    </p>

                    <p>
                        Purchase status:{" "}
                        {purchase.status.replace(
                            /_/g,
                            " "
                        )}
                    </p>
                </div>

                <button
                    type="button"
                    disabled={
                        refreshing ||
                        mutation.isPending
                    }
                    onClick={() => {
                        void purchaseQuery.refetch();
                        void historyQuery.refetch();
                    }}
                >
                    Refresh
                </button>
            </header>

            <PaymentBalance
                balance={balance}
                estimated
            />

            {!eligibleStatus && (
                <div className="pay-alert pay-alert-warning">
                    New payments are unavailable
                    for draft or cancelled
                    purchase orders.
                </div>
            )}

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
                {(canStartPayment || hasPending) && (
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
                            : "Record supplier payment"}
                    </button>
                )}
            </div>

            <PaymentHistory
                payments={history}
                onView={setPaymentId}
            />

            {formOpen &&
                (eligibleStatus || hasPending) && (
                    <PaymentForm
                        key={`purchase-${purchaseId}`}
                        scope={scope}
                        target="PURCHASE"
                        targetId={purchaseId}
                        documentReference={
                            purchase.reference
                        }
                        remaining={balance.remaining}
                        onSubmit={async (request) => {
                            await mutation.mutateAsync({
                                purchaseId,
                                request,
                            });

                            setSuccess(
                                "Supplier payment recorded successfully."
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
                    target="PURCHASE"
                    targetId={purchaseId}
                    canManage={canManage}
                    onClose={() =>
                        setPaymentId(null)
                    }
                />
            )}
        </section>
    );
}