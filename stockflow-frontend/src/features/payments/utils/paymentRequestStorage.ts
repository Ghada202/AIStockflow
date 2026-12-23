import type {
    InvoicePaymentRequest,
} from "../../../types/commercial";

import {
    PAYMENT_METHODS,
    parsePaymentAmount,
} from "./paymentCalculations";

import type {
    PaymentTarget,
} from "./paymentCalculations";

export type PaymentPayload =
    InvoicePaymentRequest;

export interface PendingPayment {
    target: PaymentTarget;
    targetId: number;
    request: PaymentPayload;
}

function storageKey(
    scope: string,
    target: PaymentTarget,
    targetId: number
): string {
    return (
        `stockflow:v6:payment:` +
        `${encodeURIComponent(scope)}:` +
        `${target}:${targetId}`
    );
}

export function loadPendingPayment(
    scope: string,
    target: PaymentTarget,
    targetId: number
): PendingPayment | null {
    const raw = sessionStorage.getItem(
        storageKey(scope, target, targetId)
    );

    if (!raw) {
        return null;
    }

    const pending =
        JSON.parse(raw) as PendingPayment;

    const request = pending?.request;

    if (
        pending.target !== target ||
        pending.targetId !== targetId ||
        !request ||
        typeof request.requestKey !== "string" ||
        !request.requestKey ||
        request.requestKey.length > 100 ||
        typeof request.amount !== "number" ||
        parsePaymentAmount(
            String(request.amount)
        ) === null ||
        !PAYMENT_METHODS.includes(
            request.method
        ) ||
        (
            request.reference != null &&
            (
                typeof request.reference !==
                "string" ||
                request.reference.length > 100
            )
        )
    ) {
        throw new Error(
            "Pending payment data is invalid. " +
            "Reconcile the payment before continuing."
        );
    }

    return pending;
}

export function savePendingPayment(
    scope: string,
    pending: PendingPayment
): void {
    sessionStorage.setItem(
        storageKey(
            scope,
            pending.target,
            pending.targetId
        ),
        JSON.stringify(pending)
    );
}

export function clearPendingPayment(
    scope: string,
    target: PaymentTarget,
    targetId: number
): void {
    sessionStorage.removeItem(
        storageKey(scope, target, targetId)
    );
}

export function createPaymentRequestKey():
    string {
    return crypto.randomUUID();
}