import type { ReactNode } from "react";

import {
    TrendingUp,
    TrendingDown,
    Minus,
    type LucideIcon,
} from "lucide-react";

import { cn } from "../../lib/utils";

export type KpiTone =
    | "blue"
    | "green"
    | "orange"
    | "red"
    | "purple"
    | "cyan";

export interface KpiCardProps {
    title: string;
    value: ReactNode;
    icon: LucideIcon;
    tone?: KpiTone;
    description?: string;
    trend?: {
        value: string;
        direction: "up" | "down" | "neutral";
        positive?: boolean;
        label?: string;
    };
    loading?: boolean;
    className?: string;
}

export default function KpiCard({
                                    title,
                                    value,
                                    icon: Icon,
                                    tone = "blue",
                                    description,
                                    trend,
                                    loading = false,
                                    className,
                                }: KpiCardProps) {
    const TrendIcon =
        trend?.direction === "up"
            ? TrendingUp
            : trend?.direction === "down"
                ? TrendingDown
                : Minus;

    const trendClass =
        trend?.direction === "neutral" ||
        trend?.positive === undefined
            ? "sf-kpi-trend--neutral"
            : trend.positive
                ? "sf-kpi-trend--positive"
                : "sf-kpi-trend--negative";

    return (
        <article
            aria-busy={loading}
            className={cn(
                "sf-kpi-card",
                className
            )}
        >
            <div className="sf-kpi-header">
                <span className="sf-kpi-title">
                    {title}
                </span>

                <div
                    className={cn(
                        "sf-kpi-icon",
                        `sf-kpi-icon--${tone}`
                    )}
                >
                    <Icon size={22} aria-hidden="true" />
                </div>
            </div>

            {loading ? (
                <div
                    className="sf-skeleton sf-kpi-skeleton"
                    role="status"
                    aria-label={`Loading ${title}`}
                />
            ) : (
                <div className="sf-kpi-value">
                    {value}
                </div>
            )}

            {!loading && trend && (
                <div className="sf-kpi-trend-row">
                    <span
                        className={cn(
                            "sf-kpi-trend",
                            trendClass
                        )}
                    >
                        <TrendIcon size={15} />
                        {trend.value}
                    </span>

                    {trend.label && (
                        <span className="sf-kpi-description">
                            {trend.label}
                        </span>
                    )}
                </div>
            )}

            {!loading && description && (
                <span className="sf-kpi-description">
                    {description}
                </span>
            )}
        </article>
    );
}