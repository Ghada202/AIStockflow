import {
    useEffect,
    useRef,
    useState,
} from "react";

import { Link } from "react-router-dom";

import {
    Bell,
    ChevronRight,
    RefreshCw,
} from "lucide-react";

import { useAuth } from "../../../context/Auth";
import { PERMISSIONS } from "../../../config/permissions";

import {
    LoadingSpinner,
    EmptyState,
    ErrorState,
} from "../../../components/ui";

import {
    useUnresolvedNotificationCount,
    useRecentNotifications,
} from "../hooks/useNotifications";

import {
    getNotificationMeta,
    formatRelativeTime,
} from "../utils/notificationUtils";

export default function NotificationBell() {
    const { user, can } = useAuth();

    const [open, setOpen] = useState(false);

    const containerRef = useRef<HTMLDivElement>(null);
    const buttonRef = useRef<HTMLButtonElement>(null);

    const allowed = can(
        PERMISSIONS.NOTIFICATION_VIEW
    );

    const role = allowed
        ? user?.role
        : undefined;

    const count = useUnresolvedNotificationCount(role);

    const recent = useRecentNotifications(
        role,
        open
    );

    useEffect(() => {
        if (!open) return;

        const handleClick = (event: PointerEvent) => {
            if (
                event.target instanceof Node &&
                !containerRef.current?.contains(event.target)
            ) {
                setOpen(false);
            }
        };

        const handleKey = (event: KeyboardEvent) => {
            if (event.key === "Escape") {
                setOpen(false);
                buttonRef.current?.focus();
            }
        };

        document.addEventListener(
            "pointerdown",
            handleClick
        );

        document.addEventListener(
            "keydown",
            handleKey
        );

        return () => {
            document.removeEventListener(
                "pointerdown",
                handleClick
            );

            document.removeEventListener(
                "keydown",
                handleKey
            );
        };
    }, [open]);

    if (!allowed) return null;

    const unresolved = count.data;

    return (
        <div
            className="nt-bell-container"
            ref={containerRef}
        >
            <button
                ref={buttonRef}
                type="button"
                className="nt-bell-button"
                aria-label={
                    unresolved === undefined
                        ? "Notifications"
                        : `Notifications, ${unresolved} unresolved`
                }
                aria-expanded={open}
                aria-controls="nt-dropdown"
                onClick={() =>
                    setOpen((previous) => !previous)
                }
            >
                <Bell size={21} />

                {unresolved !== undefined &&
                    unresolved > 0 && (
                        <span className="nt-bell-count">
                        {unresolved > 99
                            ? "99+"
                            : unresolved}
                    </span>
                    )}
            </button>

            {open && (
                <section
                    id="nt-dropdown"
                    className="nt-dropdown"
                    aria-label="Recent notifications"
                >
                    <div className="nt-dropdown-header">
                        <div>
                            <h3>Notifications</h3>

                            <p>
                                {unresolved === undefined
                                    ? "Count unavailable"
                                    : `${unresolved} unresolved`}
                            </p>
                        </div>

                        <button
                            type="button"
                            className="nt-bell-button"
                            aria-label="Refresh notifications"
                            disabled={recent.isFetching}
                            onClick={() => {
                                void recent.refetch();
                                void count.refetch();
                            }}
                        >
                            <RefreshCw
                                size={17}
                                className={
                                    recent.isFetching
                                        ? "sf-spin"
                                        : ""
                                }
                            />
                        </button>
                    </div>

                    <div className="nt-dropdown-body">
                        {recent.isPending ? (
                            <LoadingSpinner size="sm" />
                        ) : recent.isError ? (
                            <ErrorState
                                message="Unable to load notifications."
                                onRetry={() => {
                                    void recent.refetch();
                                }}
                            />
                        ) : (
                            <>
                                {(recent.data?.content.length ?? 0) === 0 ? (
                                    <EmptyState
                                        icon={Bell}
                                        title="All caught up"
                                        description="No unresolved notifications."
                                    />
                                ) : (
                                    recent.data?.content.map(
                                        (notification) => {
                                            const meta =
                                                getNotificationMeta(
                                                    notification.type
                                                );

                                            const Icon = meta.icon;

                                            return (
                                                <Link
                                                    key={notification.id}
                                                    className="nt-dropdown-item"
                                                    to="/notifications"
                                                    onClick={() =>
                                                        setOpen(false)
                                                    }
                                                >
                                                    <div
                                                        className={
                                                            `nt-icon nt-icon--${meta.tone}`
                                                        }
                                                    >
                                                        <Icon size={18} />
                                                    </div>

                                                    <div>
                                                        <strong>
                                                            {meta.title}
                                                        </strong>

                                                        <p>
                                                            {notification.message}
                                                        </p>

                                                        <small>
                                                            {formatRelativeTime(
                                                                notification.createdAt
                                                            )}
                                                        </small>
                                                    </div>
                                                </Link>
                                            );
                                        }
                                    )
                                )}
                            </>
                        )}
                    </div>

                    <Link
                        to="/notifications"
                        className="nt-dropdown-footer"
                        onClick={() => setOpen(false)}
                    >
                        View all notifications
                        <ChevronRight size={16} />
                    </Link>
                </section>
            )}
        </div>
    );
}