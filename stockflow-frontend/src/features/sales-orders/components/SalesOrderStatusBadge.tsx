import type {
    SalesStatus,
} from "../../../types/commercial";

const LABELS: Record<SalesStatus, string> = {
    DRAFT: "Draft",
    CONFIRMED: "Confirmed",
    CANCELLED: "Cancelled",
};

interface Props {
    status: SalesStatus;
}

export function SalesOrderStatusBadge({
                                          status,
                                      }: Props) {
    return (
        <span
            className={
                `so-status so-status-${status.toLowerCase()}`
            }
        >
            {LABELS[status]}
        </span>
    );
}