import type { ReactNode } from "react";
import { Inbox, type LucideIcon } from "lucide-react";

import { cn } from "../../lib/utils";
import Button from "./Button";

export interface EmptyStateProps {
    title?: string;
    description?: string;
    icon?: LucideIcon;
    actionLabel?: string;
    onAction?: () => void;
    action?: ReactNode;
    className?: string;
}

export default function EmptyState({
                                       title = "No records found",
                                       description = "There is no data to display.",
                                       icon: Icon = Inbox,
                                       actionLabel,
                                       onAction,
                                       action,
                                       className,
                                   }: EmptyStateProps) {
    return (
        <div className={cn("sf-empty-state", className)}>
            <div className="sf-empty-icon">
                <Icon size={36} aria-hidden="true" />
            </div>

            <h3 className="sf-state-title">
                {title}
            </h3>

            <p className="sf-state-description">
                {description}
            </p>

            {action ??
                (actionLabel && onAction && (
                    <Button onClick={onAction}>
                        {actionLabel}
                    </Button>
                ))}
        </div>
    );
}