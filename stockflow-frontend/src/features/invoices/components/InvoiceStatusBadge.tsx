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

export function InvoiceStatusBadge({
                                       status,
                                   }: Props) {
    return (
        <span
            className={
                `inv-status inv-status-${status.toLowerCase()}`
            }
        >
            <span className="inv-status-dot" />

            {LABELS[status]}
        </span>
    );
}