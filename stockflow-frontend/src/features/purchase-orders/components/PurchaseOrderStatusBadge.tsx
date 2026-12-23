import type {
    PurchaseStatus,
} from "../../../types/commercial";

const LABELS: Record<PurchaseStatus, string> = {
    DRAFT: "Draft",
    CONFIRMED: "Confirmed",
    PARTIALLY_RECEIVED: "Partially received",
    RECEIVED: "Received",
    CANCELLED: "Cancelled",
};

interface Props {
    status: PurchaseStatus;
}

export function PurchaseOrderStatusBadge({
                                             status,
                                         }: Props) {
    return (
        <span
            className={`po-status po-status-${status.toLowerCase()}`}
        >
      {LABELS[status]}
    </span>
    );
}