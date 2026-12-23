import { Link } from "react-router-dom";

import {
    Check,
    ExternalLink,
} from "lucide-react";

import {
    Button,
    StatusBadge,
} from "../../../components/ui";

import {
    getNotificationMeta,
    canResolveNotification,
    formatRelativeTime,
    formatNotificationDate,
} from "../utils/notificationUtils";

import type {
    NotificationResponse,
} from "../../../types";

interface Props {
    notification: NotificationResponse;
    canResolve?: boolean;
    resolving?: boolean;
    onResolve?: (id: number) => void;
}

export default function NotificationCard({
                                             notification,
                                             canResolve = false,
                                             resolving = false,
                                             onResolve,
                                         }: Props) {
    const meta = getNotificationMeta(
        notification.type
    );

    const Icon = meta.icon;

    const eligible =
        canResolve &&
        canResolveNotification(notification) &&
        !!onResolve;

    return (
        <article
            className={
                `nt-card ${
                    notification.resolved
                        ? "nt-card--resolved"
                        : ""
                }`
            }
        >
            <div
                className={
                    `nt-icon nt-icon--${meta.tone}`
                }
            >
                <Icon size={22} />
            </div>

            <div className="nt-content">
                <div className="nt-card-heading">
                    <h3>{meta.title}</h3>

                    <StatusBadge
                        status={
                            notification.resolved
                                ? "RESOLVED"
                                : "UNRESOLVED"
                        }
                    />
                </div>

                <p className="nt-message">
                    {notification.message}
                </p>

                <div className="nt-metadata">
                    <span>{notification.scope}</span>

                    {notification.productName && (
                        <span>
                            {notification.productName}
                        </span>
                    )}

                    {notification.warehouseName && (
                        <span>
                            {notification.warehouseName}
                        </span>
                    )}

                    {notification.transferReference && (
                        <span>
                            {notification.transferReference}
                        </span>
                    )}
                </div>

                <div className="nt-card-footer">
                    <time
                        dateTime={notification.createdAt}
                        title={formatNotificationDate(
                            notification.createdAt
                        )}
                    >
                        {formatRelativeTime(
                            notification.createdAt
                        )}
                    </time>

                    {notification.resolvedAt && (
                        <span>
                            Resolved: {
                            formatNotificationDate(
                                notification.resolvedAt
                            )
                        }
                        </span>
                    )}

                    <div className="nt-card-actions">
                        {notification.transferId && (
                            <Link
                                className="nt-link"
                                to={
                                    `/transfers/${notification.transferId}`
                                }
                            >
                                View transfer
                                <ExternalLink size={14} />
                            </Link>
                        )}

                        {notification.warehouseId &&
                            !notification.transferId && (
                                <Link
                                    className="nt-link"
                                    to={
                                        `/warehouses/${notification.warehouseId}`
                                    }
                                >
                                    View warehouse
                                    <ExternalLink size={14} />
                                </Link>
                            )}

                        {eligible && (
                            <Button
                                size="sm"
                                variant="outline"
                                loading={resolving}
                                leftIcon={<Check size={15} />}
                                onClick={() =>
                                    onResolve(notification.id)
                                }
                            >
                                Resolve
                            </Button>
                        )}
                    </div>
                </div>
            </div>
        </article>
    );
}