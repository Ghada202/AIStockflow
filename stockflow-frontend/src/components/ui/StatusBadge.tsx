import { cn } from "../../lib/utils";

export type StatusTone =
    | "success"
    | "warning"
    | "danger"
    | "info"
    | "neutral";

export interface StatusBadgeProps {
    status: string;
    label?: string;
    tone?: StatusTone;
    showDot?: boolean;
    className?: string;
}

const STATUS_CONFIG: Record<
    string,
    { label: string; tone: StatusTone }
> = {
    AVAILABLE: {
        label: "In stock",
        tone: "success",
    },
    IN_STOCK: {
        label: "In stock",
        tone: "success",
    },
    HEALTHY: {
        label: "Healthy",
        tone: "success",
    },
    LOW_STOCK: {
        label: "Low stock",
        tone: "warning",
    },
    OUT_OF_STOCK: {
        label: "Out of stock",
        tone: "danger",
    },
    ACTIVE: {
        label: "Active",
        tone: "success",
    },
    INACTIVE: {
        label: "Inactive",
        tone: "neutral",
    },
    ARCHIVED: {
        label: "Archived",
        tone: "neutral",
    },
    PENDING: {
        label: "Pending",
        tone: "warning",
    },
    COMPLETED: {
        label: "Completed",
        tone: "success",
    },
    CANCELLED: {
        label: "Cancelled",
        tone: "danger",
    },
    RESOLVED: {
        label: "Resolved",
        tone: "success",
    },
    UNRESOLVED: {
        label: "Unresolved",
        tone: "warning",
    },
    IN: {
        label: "Stock entry",
        tone: "success",
    },
    OUT: {
        label: "Stock exit",
        tone: "danger",
    },
    ADJUSTMENT: {
        label: "Adjustment",
        tone: "info",
    },
    ROLE_ADMIN: {
        label: "Administrator",
        tone: "info",
    },
    ROLE_MANAGER: {
        label: "Manager",
        tone: "success",
    },
    ROLE_EMPLOYEE: {
        label: "Employee",
        tone: "neutral",
    },
    DEFAULT: {
        label: "Default",
        tone: "info",
    },
};

export default function StatusBadge({
                                        status,
                                        label,
                                        tone,
                                        showDot = true,
                                        className,
                                    }: StatusBadgeProps) {
    const normalized = status
        .trim()
        .toUpperCase()
        .replace(/[\s-]+/g, "_");

    const config = STATUS_CONFIG[normalized];

    const resolvedTone =
        tone ?? config?.tone ?? "neutral";

    const resolvedLabel =
        label ??
        config?.label ??
        status.replace(/_/g, " ");

    return (
        <span
            className={cn(
                "sf-badge",
                `sf-badge--${resolvedTone}`,
                className
            )}
        >
            {showDot && (
                <span
                    className="sf-badge-dot"
                    aria-hidden="true"
                />
            )}

            {resolvedLabel}
        </span>
    );
}