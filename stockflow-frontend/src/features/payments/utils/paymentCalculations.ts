import type {
    PaymentMethod,
    PaymentStatus,
} from "../../../types/commercial";

export const PAYMENT_METHODS: PaymentMethod[] = [
    "CASH",
    "CARD",
    "BANK_TRANSFER",
    "CHEQUE",
];

export const PAYMENT_METHOD_LABELS:
    Record<PaymentMethod, string> = {
    CASH: "Cash",
    CARD: "Card",
    BANK_TRANSFER: "Bank transfer",
    CHEQUE: "Cheque",
};

export type PaymentTarget =
    "INVOICE" | "PURCHASE";

export interface PaymentBalanceData {
    total: number;
    paid: number;
    remaining: number;
    status: PaymentStatus;
}

export function toMillimes(
    amount: number
): number {
    if (
        !Number.isFinite(amount) ||
        amount < 0
    ) {
        throw new Error("Invalid monetary amount.");
    }

    const result = Math.round(amount * 1000);

    if (!Number.isSafeInteger(result)) {
        throw new Error(
            "Amount exceeds safe frontend precision."
        );
    }

    return result;
}

export function fromMillimes(
    amount: number
): number {
    return amount / 1000;
}

export function parsePaymentAmount(
    raw: string
): number | null {
    const normalized = raw
        .trim()
        .replace(",", ".");

    if (
        !/^\d{1,16}(\.\d{1,3})?$/.test(
            normalized
        )
    ) {
        return null;
    }

    const [whole = "0", fraction = ""] =
        normalized.split(".");

    const millimes =
        Number(whole) * 1000 +
        Number(fraction.padEnd(3, "0"));

    if (
        !Number.isSafeInteger(millimes) ||
        millimes <= 0
    ) {
        return null;
    }

    const amount = fromMillimes(millimes);

    if (
        Math.round(amount * 1000) !== millimes ||
        amount.toFixed(3) !==
        `${Number(whole)}.${fraction.padEnd(3, "0")}`
    ) {
        return null;
    }

    return amount;
}

export function formatPaymentMoney(
    amount: number
): string {
    if (!Number.isFinite(amount)) {
        return "—";
    }

    return new Intl.NumberFormat("fr-TN", {
        style: "currency",
        currency: "TND",
        minimumFractionDigits: 3,
        maximumFractionDigits: 3,
    }).format(amount);
}

export function formatPaymentDate(
    value: string
): string {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "—";
    }

    return new Intl.DateTimeFormat("en-GB", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "Africa/Tunis",
    }).format(date);
}

export function calculatePaymentBalance(
    total: number,
    payments: readonly { amount: number }[]
): PaymentBalanceData {
    const totalMillimes = toMillimes(total);

    const paidMillimes = payments.reduce(
        (sum, payment) => {
            const next =
                sum + toMillimes(payment.amount);

            if (!Number.isSafeInteger(next)) {
                throw new Error(
                    "Payment total exceeds safe precision."
                );
            }

            return next;
        },
        0
    );

    if (paidMillimes > totalMillimes) {
        throw new Error(
            "Recorded payments exceed document total."
        );
    }

    const remainingMillimes =
        totalMillimes - paidMillimes;

    return {
        total: fromMillimes(totalMillimes),
        paid: fromMillimes(paidMillimes),
        remaining: fromMillimes(
            remainingMillimes
        ),
        status:
            remainingMillimes === 0
                ? "PAID"
                : paidMillimes === 0
                    ? "UNPAID"
                    : "PARTIALLY_PAID",
    };
}

export function validatePaymentAmount(
    raw: string,
    remaining: number
): string | null {
    const amount = parsePaymentAmount(raw);

    if (amount === null) {
        return (
            "Enter a positive amount " +
            "with up to 3 decimal places."
        );
    }

    try {
        if (
            toMillimes(amount) >
            toMillimes(remaining)
        ) {
            return (
                "Amount cannot exceed " +
                "the remaining balance."
            );
        }
    } catch {
        return "Amount exceeds safe precision.";
    }

    return null;
}

export function getPaymentProgress(
    total: number,
    paid: number
): number {
    if (total === 0) {
        return 100;
    }

    return Math.max(
        0,
        Math.min(100, (paid / total) * 100)
    );
}