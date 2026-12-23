import { Link } from "react-router-dom";
import { Bell, ArrowRight } from "lucide-react";

import { useAuth } from "../../../context/Auth";
import { PERMISSIONS } from "../../../config/permissions";

import {
    LoadingSpinner,
    EmptyState,
    ErrorState,
} from "../../../components/ui";

import {
    useRecentNotifications,
} from "../../notifications/hooks/useNotifications";

import {
    getNotificationMeta,
    formatRelativeTime,
} from "../../notifications/utils/notificationUtils";

export default function RecentNotifications() {
    const { user, can } = useAuth();

    const allowed = can(
        PERMISSIONS.NOTIFICATION_VIEW
    );

    const query = useRecentNotifications(
        allowed ? user?.role : undefined,
        allowed
    );

    if (!allowed) return null;

    return (
        <section className="dv5-upgrade-panel">
            <div className="dv5-section-heading">
                <div>
                    <h2>Recent notifications</h2>
                    <p>Latest unresolved alerts across all warehouses</p>
                </div>

                <Link
                    to="/notifications"
                    className="dv5-action-link"
                >
                    View all
                    <ArrowRight size={16} />
                </Link>
            </div>

            {query.isPending ? (
                <LoadingSpinner />
            ) : query.isError ? (
                <ErrorState
                    message="Unable to load notifications."
                    onRetry={() => {
                        void query.refetch();
                    }}
                />
            ) : !query.data?.content.length ? (
                <EmptyState
                    icon={Bell}
                    title="All caught up"
                    description="No unresolved notifications."
                />
            ) : (
                <div className="dv5-notification-list">
                    {query.data.content.map((item) => {
                        const meta = getNotificationMeta(
                            item.type
                        );

                        const Icon = meta.icon;

                        return (
                            <Link
                                key={item.id}
                                to="/notifications"
                                className="dv5-notification-row"
                            >
                                <div
                                    className={
                                        `nt-icon nt-icon--${meta.tone}`
                                    }
                                >
                                    <Icon size={20} />
                                </div>

                                <div className="dv5-notification-content">
                                    <strong>{meta.title}</strong>
                                    <p>{item.message}</p>
                                    <small>
                                        {formatRelativeTime(
                                            item.createdAt
                                        )}
                                    </small>
                                </div>

                                <ArrowRight size={16} />
                            </Link>
                        );
                    })}
                </div>
            )}
        </section>
    );
}