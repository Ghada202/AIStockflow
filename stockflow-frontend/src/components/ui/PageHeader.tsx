import type { ReactNode } from "react";

import {
    ChevronRight,
    ArrowLeft,
} from "lucide-react";

import { Link } from "react-router-dom";
import { cn } from "../../lib/utils";

export interface BreadcrumbItem {
    label: string;
    href?: string;
}

export interface PageHeaderProps {
    title: string;
    description?: string;
    breadcrumbs?: BreadcrumbItem[];
    actions?: ReactNode;
    backTo?: string;
    className?: string;
}

export default function PageHeader({
                                       title,
                                       description,
                                       breadcrumbs,
                                       actions,
                                       backTo,
                                       className,
                                   }: PageHeaderProps) {
    return (
        <div
            className={cn(
                "sf-page-header",
                className
            )}
        >
            {breadcrumbs && breadcrumbs.length > 0 && (
                <nav
                    className="sf-breadcrumbs"
                    aria-label="Breadcrumb"
                >
                    {breadcrumbs.map((item, index) => {
                        const isLast =
                            index === breadcrumbs.length - 1;

                        return (
                            <span
                                key={`${item.label}-${index}`}
                                className="sf-breadcrumb-item"
                            >
                                {index > 0 && (
                                    <ChevronRight
                                        size={14}
                                        aria-hidden="true"
                                    />
                                )}

                                {item.href && !isLast ? (
                                    <Link to={item.href}>
                                        {item.label}
                                    </Link>
                                ) : (
                                    <span
                                        aria-current={
                                            isLast
                                                ? "page"
                                                : undefined
                                        }
                                    >
                                        {item.label}
                                    </span>
                                )}
                            </span>
                        );
                    })}
                </nav>
            )}

            <div className="sf-page-header-main">
                <div className="sf-page-heading">
                    {backTo && (
                        <Link
                            to={backTo}
                            className="sf-page-back"
                            aria-label="Go back"
                        >
                            <ArrowLeft size={20} />
                        </Link>
                    )}

                    <div>
                        <h1 className="sf-page-title">
                            {title}
                        </h1>

                        {description && (
                            <p className="sf-page-description">
                                {description}
                            </p>
                        )}
                    </div>
                </div>

                {actions && (
                    <div className="sf-page-actions">
                        {actions}
                    </div>
                )}
            </div>
        </div>
    );
}