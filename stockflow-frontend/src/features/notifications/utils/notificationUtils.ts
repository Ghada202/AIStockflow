import {
    AlertTriangle,
    PackageX,
    Clock,
    CheckCircle,
    XCircle,
    Bell,
    type LucideIcon,
} from "lucide-react";

import type {
    NotificationResponse,
} from "../../../types";

interface NotificationMeta {
    title: string;
    icon: LucideIcon;
    tone: "warning" | "danger" | "info" | "success" | "neutral";
}

const META: Record<string, NotificationMeta> = {
    LOW_STOCK: {
        title: "Global low stock",
        icon: AlertTriangle,
        tone: "warning",
    },

    OUT_OF_STOCK: {
        title: "Global out of stock",
        icon: PackageX,
        tone: "danger",
    },

    WAREHOUSE_LOW_STOCK: {
        title: "Warehouse low stock",
        icon: AlertTriangle,
        tone: "warning",
    },

    WAREHOUSE_OUT_OF_STOCK: {
        title: "Warehouse out of stock",
        icon: PackageX,
        tone: "danger",
    },

    TRANSFER_PENDING: {
        title: "Transfer pending",
        icon: Clock,
        tone: "info",
    },

    TRANSFER_COMPLETED: {
        title: "Transfer completed",
        icon: CheckCircle,
        tone: "success",
    },

    TRANSFER_CANCELLED: {
        title: "Transfer cancelled",
        icon: XCircle,
        tone: "neutral",
    },
};

export function getNotificationMeta(
    type: string
): NotificationMeta {
    return META[type] ?? {
        title: "Notification",
        icon: Bell,
        tone: "neutral",
    };
}

export function canResolveNotification(
    notification: NotificationResponse
): boolean {
    return (
        !notification.resolved &&
        (
            notification.type === "TRANSFER_COMPLETED" ||
            notification.type === "TRANSFER_CANCELLED"
        )
    );
}

export function formatNotificationDate(
    value: string
): string {
    return new Intl.DateTimeFormat("fr-TN", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "Africa/Tunis",
    }).format(new Date(value));
}

export function formatRelativeTime(
    value: string
): string {
    const timestamp = new Date(value).getTime();

    if (!Number.isFinite(timestamp)) {
        return "Unknown date";
    }

    const seconds = Math.max(
        0,
        Math.floor((Date.now() - timestamp) / 1000)
    );

    if (seconds < 60) {
        return "Just now";
    }

    const minutes = Math.floor(seconds / 60);

    if (minutes < 60) {
        return `${minutes} min ago`;
    }

    const hours = Math.floor(minutes / 60);

    if (hours < 24) {
        return `${hours} h ago`;
    }

    const days = Math.floor(hours / 24);

    if (days < 7) {
        return `${days} d ago`;
    }

    return formatNotificationDate(value);
}