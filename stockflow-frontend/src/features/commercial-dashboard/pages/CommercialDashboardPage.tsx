import { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { ArrowUpRight, RefreshCw } from "lucide-react";

import { getCommercialErrorMessage } from "../../../hooks/commercial";
import { useCommercialDashboard } from "../hooks/useCommercialDashboard";
import { formatTnd, monthLabel } from "../utils/dashboardMetrics";
import type { PeriodMonths } from "../utils/dashboardTypes";
import { MAX_SUPPLIER_HISTORIES } from "../api/commercialDashboard.api";

import "../commercial-dashboard.css";

interface KpiCardProps {
    label: string;
    value: string | number;
    detail: string;
    to?: string;
}

function KpiCard({ label, value, detail, to }: KpiCardProps) {
    return (
        <article className="cd-kpi">
            <div className="cd-kpi-heading">
                <h3>{label}</h3>
                {to && (
                    <Link to={to} className="cd-kpi-link" aria-label={`Open ${label.toLowerCase()}`}>
                        <ArrowUpRight size={16} aria-hidden="true" />
                    </Link>
                )}
            </div>
            <strong className="cd-kpi-value">{value}</strong>
            <p>{detail}</p>
        </article>
    );
}

interface ComparisonRow {
    month: string;
    first: number;
    second: number;
}

interface ComparisonChartProps {
    title: string;
    description: string;
    rows: ComparisonRow[];
    firstLabel: string;
    secondLabel: string;
    format: (value: number) => string;
}

function ComparisonChart({
    title, description, rows, firstLabel, secondLabel, format,
}: ComparisonChartProps) {
    const maximum = Math.max(1, ...rows.flatMap(row => [row.first, row.second]));

    return (
        <article className="cd-panel cd-chart">
            <h3>{title}</h3>
            <p className="cd-muted">{description}</p>
            <div className="cd-legend">
                <span><i className="cd-first" />{firstLabel}</span>
                <span><i className="cd-second" />{secondLabel}</span>
            </div>
            <div className="cd-chart-rows">
                {rows.map(row => (
                    <div className="cd-chart-row" key={row.month}>
                        <span className="cd-month">{monthLabel(row.month)}</span>
                        <div className="cd-bar-group">
                            <div className="cd-bar-line" role="group" aria-label={`${firstLabel}, ${monthLabel(row.month)}: ${format(row.first)}`}>
                                <div className="cd-track" aria-hidden="true">
                                    <div className="cd-bar cd-first" style={{ width: `${row.first / maximum * 100}%` }} />
                                </div>
                                <span>{format(row.first)}</span>
                            </div>
                            <div className="cd-bar-line" role="group" aria-label={`${secondLabel}, ${monthLabel(row.month)}: ${format(row.second)}`}>
                                <div className="cd-track" aria-hidden="true">
                                    <div className="cd-bar cd-second" style={{ width: `${row.second / maximum * 100}%` }} />
                                </div>
                                <span>{format(row.second)}</span>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </article>
    );
}

function errorMessage(error: unknown): string {
    // Preserve explicit pagination/aggregation error messages. Axios and
    // commercial backend errors continue through the existing formatter.
    if (error instanceof Error && error.name === "Error") return error.message;
    return getCommercialErrorMessage(error);
}

function displayUpdatedAt(value: string): string {
    return new Intl.DateTimeFormat("en-GB", {
        timeZone: "Africa/Tunis", dateStyle: "medium", timeStyle: "short",
    }).format(new Date(value));
}

export default function CommercialDashboardPage() {
    const [months, setMonths] = useState<PeriodMonths>(6);
    const {
        canAccess, canFinance, canSupplierPayments, period, dashboardQuery,
        supplierQuery, supplierLimitReached, refresh, refreshSupplier,
    } = useCommercialDashboard(months);

    if (!canAccess) return <Navigate to="/403" replace />;

    const data = dashboardQuery.isError ? undefined : dashboardQuery.data;
    const operations = data?.operations;
    const financial = canFinance ? data?.finance : null;
    const supplier = canSupplierPayments && !supplierQuery.isError
        ? supplierQuery.data
        : undefined;

    return (
        <section className="cd-page" aria-label="Commercial dashboard">
            <header className="cd-header">
                <div>
                    <h1>Commercial dashboard</h1>
                    <p>Purchase, sales, invoice and payment performance.</p>
                </div>
                <div className="cd-controls">
                    <label>
                        Period
                        <select
                            value={months}
                            onChange={event => {
                                const value = Number(event.target.value);
                                if (value === 3 || value === 6 || value === 12) setMonths(value);
                            }}
                        >
                            <option value={3}>Last 3 months</option>
                            <option value={6}>Last 6 months</option>
                            <option value={12}>Last 12 months</option>
                        </select>
                    </label>
                    <button type="button" onClick={refresh} disabled={dashboardQuery.isFetching} className="cd-refresh">
                        <RefreshCw size={16} aria-hidden="true" />
                        {dashboardQuery.isFetching ? "Refreshing…" : "Refresh"}
                    </button>
                </div>
            </header>

            <div className="cd-period">
                <span>{monthLabel(period.startMonth)} – {monthLabel(period.endMonth)} · Tunisia time</span>
                {data && <span>Updated {displayUpdatedAt(data.loadedAt)}{dashboardQuery.isFetching ? " · Refreshing" : ""}</span>}
            </div>

            {dashboardQuery.isPending && !data && (
                <div className="cd-panel cd-message" role="status">
                    Loading commercial documents and calculating KPIs…
                </div>
            )}

            {dashboardQuery.isError && (
                <div className="cd-panel cd-error" role="alert">
                    <strong>Unable to load the dashboard</strong>
                    <p>{errorMessage(dashboardQuery.error)}</p>
                    <button type="button" className="cd-refresh" onClick={refresh}>Try again</button>
                </div>
            )}

            {operations && (
                <>
                    <section className="cd-section" aria-labelledby="cd-operations-title">
                        <div className="cd-section-heading">
                            <h2 id="cd-operations-title">Operations</h2>
                            <p>Orders created in the selected period; current order status.</p>
                        </div>
                        <div className="cd-kpi-grid">
                            <KpiCard label="Purchase orders" value={operations.purchaseOrders}
                                detail={`${operations.receivedOrders} fully received`} to="/purchase-orders" />
                            <KpiCard label="Awaiting reception" value={operations.pendingReceipts}
                                detail="Confirmed or partially received" to="/purchase-receipts" />
                            <KpiCard label="Sales orders" value={operations.salesOrders}
                                detail={`${operations.draftSales} drafts`} to="/sales-orders" />
                            <KpiCard label="Confirmed sales" value={operations.confirmedSales}
                                detail="Confirmed orders in this cohort" to="/sales-orders" />
                            <KpiCard label="Issued invoices" value={operations.invoices}
                                detail={`${operations.paidInvoices} fully paid`} to="/invoices" />
                            <KpiCard label="Open invoices" value={operations.unpaidInvoices + operations.partiallyPaidInvoices}
                                detail={`${operations.unpaidInvoices} unpaid · ${operations.partiallyPaidInvoices} partially paid`}
                                to="/payments/invoices" />
                        </div>
                        <ComparisonChart
                            title="Order activity by month"
                            description="Order creation dates, including draft and cancelled orders."
                            rows={operations.monthly.map(row => ({
                                month: row.month, first: row.purchaseOrders, second: row.salesOrders,
                            }))}
                            firstLabel="Purchase orders"
                            secondLabel="Sales orders"
                            format={value => value.toLocaleString("en-US")}
                        />
                    </section>

                    {financial && (
                        <section className="cd-section" aria-labelledby="cd-finance-title">
                            <div className="cd-section-heading">
                                <h2 id="cd-finance-title">Financial overview</h2>
                                <p>Invoices issued and purchases confirmed in this period. Balances are current, not cash flow for the period.</p>
                            </div>
                            <div className="cd-kpi-grid">
                                <KpiCard label="Invoiced revenue (HT)" value={formatTnd(financial.invoicedHt)}
                                    detail={`TTC: ${formatTnd(financial.invoicedTtc)}`} to="/invoices" />
                                <KpiCard label="Gross profit"
                                    value={financial.grossProfit === null ? "Unavailable" : formatTnd(financial.grossProfit)}
                                    detail={financial.grossProfitMissing > 0
                                        ? `${financial.grossProfitMissing} confirmed sales lack historical cost information`
                                        : "Backend profit on sales confirmed in the period"} to="/sales-orders" />
                                <KpiCard label="Purchase commitments (TTC)" value={formatTnd(financial.purchaseCommitments)}
                                    detail="Confirmed purchase orders, not accounting expenses" to="/purchase-orders" />
                                <KpiCard label="Customer payments recorded" value={formatTnd(financial.customerPaid)}
                                    detail="Cumulative payments on period invoices" to="/payments/invoices" />
                                <KpiCard label="Outstanding receivables" value={formatTnd(financial.customerOutstanding)}
                                    detail="Current remaining amount on period invoices" to="/payments/invoices" />
                            </div>
                            <ComparisonChart
                                title="Invoicing versus purchase commitments"
                                description="Total TTC by invoice issue month or purchase confirmation month. This is not a profit or cash-flow chart."
                                rows={financial.monthly.map(row => ({
                                    month: row.month, first: row.invoicedTtc, second: row.purchaseCommitmentsTtc,
                                }))}
                                firstLabel="Invoiced TTC"
                                secondLabel="Purchase commitments TTC"
                                format={formatTnd}
                            />

                            {canSupplierPayments && (
                                <div className="cd-supplier">
                                    <div className="cd-section-heading">
                                        <h2>Supplier balances</h2>
                                        <p>Current payments and balances for the confirmed purchases in this period.</p>
                                    </div>

                                    {supplierLimitReached ? (
                                        <div className="cd-panel cd-message" role="status">
                                            Supplier balances require more than {MAX_SUPPLIER_HISTORIES} payment histories.
                                            Select a shorter period. Other KPIs are not affected.
                                        </div>
                                    ) : supplierQuery.isError ? (
                                        <div className="cd-panel cd-error" role="alert">
                                            <strong>Supplier balances unavailable</strong>
                                            <p>{errorMessage(supplierQuery.error)}</p>
                                            <button type="button" className="cd-refresh" onClick={refreshSupplier}>Retry balances</button>
                                        </div>
                                    ) : supplier ? (
                                        <div className="cd-kpi-grid cd-supplier-grid">
                                            <KpiCard label="Supplier payments recorded" value={formatTnd(supplier.paid)}
                                                detail={`${supplier.purchaseCount} committed purchase orders`} to="/payments/purchases" />
                                            <KpiCard label="Outstanding supplier balance" value={formatTnd(supplier.outstanding)}
                                                detail={supplierQuery.isFetching ? "Refreshing balances…" : "Current unpaid purchase commitments"}
                                                to="/payments/purchases" />
                                        </div>
                                    ) : (
                                        <div className="cd-panel cd-message" role="status">
                                            Loading supplier payment histories…
                                        </div>
                                    )}
                                </div>
                            )}
                        </section>
                    )}
                </>
            )}
        </section>
    );
}
