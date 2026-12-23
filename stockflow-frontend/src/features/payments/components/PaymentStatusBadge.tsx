import type {
    PaymentStatus,
} from "../../../types/commercial";

const LABELS: Record<PaymentStatus, string> = {
    UNPAID: "Unpaid",
    PARTIALLY_PAID: "Partially paid",
    PAID: "Paid",
};

interface Props {
    status: PaymentStatus;
}

export function PaymentStatusBadge({
                                       status,
                                   }: Props) {
    return (
        <span
            className={
                `pay-status pay-status-${status.toLowerCase()}`
            }
        >
            <span className="pay-status-dot" />

            {LABELS[status]}
        </span>
    );
}