import type { LucideIcon } from "lucide-react";

import {
    formatCurrency,
    formatNumber,
} from "../utils/formatters";

interface DashboardKpiProps {
    title: string;
    value: number | null;
    icon: LucideIcon;
    description?: string;
    currency?: boolean;
    tone?:
        | "blue"
        | "green"
        | "purple"
        | "orange"
        | "red"
        | "cyan";
}

export default function DashboardKpi({
                                         title,
                                         value,
                                         icon: Icon,
                                         description,
                                         currency = false,
                                         tone = "blue",
                                     }: DashboardKpiProps) {
    return (
        <article className="dv5-kpi">
            <div className="dv5-kpi-top">
                <span>{title}</span>

                <div
                    className={`dv5-kpi-icon dv5-${tone}`}
                >
                    <Icon size={21} />
                </div>
            </div>

            <strong className="dv5-kpi-value">
                {value === null
                    ? "—"
                    : currency
                        ? formatCurrency(value)
                        : formatNumber(value)}
            </strong>

            {description && (
                <small>{description}</small>
            )}
        </article>
    );
}