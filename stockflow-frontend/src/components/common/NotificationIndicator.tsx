import { Bell } from "lucide-react";
import { Link } from "react-router-dom";

import { useAuth } from "../../context/Auth";

import {
    PERMISSIONS,
} from "../../config/permissions";

import {
    useNotificationStats,
} from "../../features/notifications/hooks/useNotifications";

import type { Role } from "../../types";

function NotificationBell({
                              role,
                          }: {
    role: Role;
}) {
    const query = useNotificationStats(role);

    const count = query.data?.unresolvedNotifications;

    const label =
        count === undefined
            ? "Notifications"
            : `${count} unresolved notifications`;

    return (
        <Link
            to="/notifications"
            className="sf-header-icon sf-notification-button"
            aria-label={label}
            title={
                query.isError
                    ? "Notification count unavailable"
                    : label
            }
        >
            <Bell size={21} />

            {count !== undefined && count > 0 && (
                <span
                    className="sf-notification-count"
                    aria-hidden="true"
                >
                    {count > 99 ? "99+" : count}
                </span>
            )}
        </Link>
    );
}

export default function NotificationIndicator() {
    const { user, can } = useAuth();

    if (
        !user ||
        !can(PERMISSIONS.NOTIFICATION_VIEW)
    ) {
        return null;
    }

    return <NotificationBell role={user.role} />;
}