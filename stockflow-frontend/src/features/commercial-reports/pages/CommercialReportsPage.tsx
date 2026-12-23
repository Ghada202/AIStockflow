import { useState } from "react";
import type { FormEvent } from "react";
import { Link, Navigate } from "react-router-dom";
import { Download, FileSpreadsheet, RefreshCw } from "lucide-react";

import { getCommercialErrorMessage } from "../../../hooks/commercial";
import { useCommercialReports } from "../hooks/useCommercialReports";
import type { ReportFilters, ReportKind, ReportResult } from "../utils/reportTypes";
import {
    defaultReportFilters, isPaymentReport, normalizeFilters, PAYMENT_METHODS,
    REPORT_LABELS, statusOptions,
} from "../utils/reportFilters";
import { columnTotal, displayCell } from "../utils/reportRows";
import { downloadReport } from "../utils/reportExport";

import "../commercial-reports.css";

function errorMessage(error: unknown): string {
    if (error instanceof Error && error.name === "Error") return error.message;
    return getCommercialErrorMessage(error);
}

function isSupplier(kind: ReportKind): boolean {
    return kind === "PURCHASES" || kind === "SUPPLIER_PAYMENTS";
}

interface ReportTableProps {
    report: ReportResult;
    pageIndex: number;
    pageSize: number;
    onPageChange: (page: number) => void;
    onPageSizeChange: (size: number) => void;
}

function ReportTable({ report, pageIndex, pageSize, onPageChange, onPageSizeChange }: ReportTableProps) {
    const pages = Math.max(1, Math.ceil(report.rows.length / pageSize));
    const page = Math.min(pageIndex, pages - 1);
    const visibleRows = report.rows.slice(page * pageSize, (page + 1) * pageSize);

    if (report.rows.length === 0) {
        return <p className="cr-empty" role="status">No records match the selected filters.</p>;
    }

    return (
        <>
            <div className="cr-table-scroll" tabIndex={0} aria-label="Report table, scroll horizontally to see all columns">
                <table className="cr-table">
                    <caption className="cr-sr-only">{REPORT_LABELS[report.kind]} — filtered results</caption>
                    <thead>
                        <tr>{report.columns.map(column => (
                            <th key={column.key} scope="col" className={column.kind === "text" ? "" : "cr-numeric"}>
                                {column.label}
                            </th>
                        ))}</tr>
                    </thead>
                    <tbody>
                        {visibleRows.map(row => (
                            <tr key={row.id}>
                                {report.columns.map(column => (
                                    <td key={column.key} className={column.kind === "text" ? "" : "cr-numeric"}>
                                        {displayCell(row.cells[column.key], column)}
                                    </td>
                                ))}
                            </tr>
                        ))}
                    </tbody>
                    {report.columns.some(column => column.total) && (
                        <tfoot>
                            <tr>
                                {report.columns.map((column, index) => {
                                    if (index === 0) return <th scope="row" key={column.key}>All rows total</th>;
                                    let total: number | null = null;
                                    try { total = columnTotal(report.rows, column); } catch { total = null; }
                                    return <td key={column.key} className="cr-numeric">
                                        {column.total ? displayCell(total, column) : ""}
                                    </td>;
                                })}
                            </tr>
                        </tfoot>
                    )}
                </table>
            </div>
            <footer className="cr-pagination">
                <span>{page * pageSize + 1}–{Math.min((page + 1) * pageSize, report.rows.length)} of {report.rows.length.toLocaleString("en-US")} records</span>
                <div>
                    <label>
                        Rows
                        <select value={pageSize} onChange={event => onPageSizeChange(Number(event.target.value))}>
                            <option value={25}>25</option>
                            <option value={50}>50</option>
                            <option value={100}>100</option>
                        </select>
                    </label>
                    <button type="button" onClick={() => onPageChange(page - 1)} disabled={page === 0}>Previous</button>
                    <span>Page {page + 1} / {pages}</span>
                    <button type="button" onClick={() => onPageChange(page + 1)} disabled={page + 1 >= pages}>Next</button>
                </div>
            </footer>
        </>
    );
}

export default function CommercialReportsPage() {
    const [draft, setDraft] = useState<ReportFilters>(() => defaultReportFilters());
    const [applied, setApplied] = useState<ReportFilters | null>(null);
    const [pageIndex, setPageIndex] = useState(0);
    const [pageSize, setPageSize] = useState(25);
    const [validationError, setValidationError] = useState("");
    const [exportError, setExportError] = useState("");

    const { query, canAccess, canFinance, canExport, allowedKinds, enabled } = useCommercialReports(applied);
    if (!canAccess) return <Navigate to="/403" replace />;

    const paymentReport = isPaymentReport(draft.kind);
    const financialReport = draft.kind === "FINANCIAL";
    const statuses = statusOptions(draft.kind);
    const specificDocument = paymentReport && draft.documentId.trim() !== "";
    const changed = applied === null || JSON.stringify(draft) !== JSON.stringify(applied);
    const report = !changed && enabled && !query.isError ? query.data : undefined;
    const exportEnabled = canExport && report !== undefined && !query.isFetching && report.rows.length > 0;

    function update<K extends keyof ReportFilters>(key: K, value: ReportFilters[K]) {
        setDraft(previous => ({ ...previous, [key]: value }));
        setValidationError("");
        setExportError("");
    }

    function changeKind(kind: ReportKind) {
        if (!allowedKinds.includes(kind)) return;
        setDraft(previous => ({
            ...defaultReportFilters(kind),
            from: previous.from, to: previous.to,
        }));
        setApplied(null);
        setPageIndex(0);
        setValidationError("");
        setExportError("");
    }

    function changeDocumentId(value: string) {
        setDraft(previous => ({
            ...previous,
            documentId: value,
            ...(value.trim() ? { keyword: "", warehouseId: "", partnerId: "" } : {}),
        }));
        setValidationError("");
        setExportError("");
    }

    function generate(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setValidationError("");
        setExportError("");
        try {
            if (!allowedKinds.includes(draft.kind)) throw new Error("Report access denied.");
            const normalized = normalizeFilters(draft);
            setDraft(normalized);
            setPageIndex(0);
            if (applied && JSON.stringify(applied) === JSON.stringify(normalized)) {
                void query.refetch();
            } else {
                setApplied(normalized);
            }
        } catch (error) {
            setApplied(null);
            setValidationError(errorMessage(error));
        }
    }

    function exportAll(format: "csv" | "xlsx") {
        if (!exportEnabled || !report || !applied) return;
        try {
            downloadReport(report, applied, format);
            setExportError("");
        } catch (error) {
            setExportError(errorMessage(error));
        }
    }

    return (
        <section className="cr-page" aria-label="Commercial reports">
            <header className="cr-header">
                <div>
                    <h1>Commercial reports</h1>
                    <p>Filter commercial documents, review results and export complete reports.</p>
                </div>
                <Link className="cr-back" to="/commercial/dashboard">Commercial dashboard</Link>
            </header>

            <div className="cr-panel">
                <form onSubmit={generate} className="cr-form">
                    <div className="cr-form-grid">
                        <label className="cr-field cr-kind">
                            Report
                            <select value={draft.kind} onChange={event => {
                                const next = allowedKinds.find(kind => kind === event.target.value);
                                if (next) changeKind(next);
                            }}>
                                {allowedKinds.map(kind => <option key={kind} value={kind}>{REPORT_LABELS[kind]}</option>)}
                            </select>
                        </label>
                        <label className="cr-field">
                            From (Tunisia date)
                            <input type="date" required value={draft.from} max={draft.to || undefined}
                                onChange={event => update("from", event.target.value)} />
                        </label>
                        <label className="cr-field">
                            To (Tunisia date)
                            <input type="date" required value={draft.to} min={draft.from || undefined}
                                onChange={event => update("to", event.target.value)} />
                        </label>
                        <label className="cr-field">
                            Warehouse ID
                            <input type="text" inputMode="numeric" placeholder="All warehouses"
                                disabled={specificDocument} value={draft.warehouseId}
                                onChange={event => update("warehouseId", event.target.value)} />
                        </label>
                        {!financialReport && (
                            <>
                                <label className="cr-field">
                                    {isSupplier(draft.kind) ? "Supplier ID" : "Customer ID"}
                                    <input type="text" inputMode="numeric" placeholder="All partners"
                                        value={draft.partnerId} disabled={specificDocument}
                                        onChange={event => update("partnerId", event.target.value)} />
                                </label>
                                <label className="cr-field">
                                    Document search
                                    <input type="search" maxLength={100} placeholder="Reference or keyword"
                                        value={draft.keyword} disabled={specificDocument}
                                        onChange={event => update("keyword", event.target.value)} />
                                </label>
                            </>
                        )}
                        {statuses.length > 0 && (
                            <label className="cr-field">
                                Status
                                <select value={draft.status} onChange={event => update("status", event.target.value)}>
                                    <option value="">All statuses</option>
                                    {statuses.map(status => <option key={status} value={status}>{status.replace(/_/g, " ")}</option>)}
                                </select>
                            </label>
                        )}
                        {paymentReport && (
                            <>
                                <label className="cr-field">
                                    {draft.kind === "SUPPLIER_PAYMENTS" ? "Purchase order ID" : "Invoice ID"}
                                    <input type="text" inputMode="numeric" placeholder="Optional specific document"
                                        value={draft.documentId} onChange={event => changeDocumentId(event.target.value)} />
                                </label>
                                <label className="cr-field">
                                    Payment method
                                    <select value={draft.method} onChange={event => update("method", event.target.value)}>
                                        <option value="">All methods</option>
                                        {PAYMENT_METHODS.map(method => <option key={method} value={method}>{method.replace(/_/g, " ")}</option>)}
                                    </select>
                                </label>
                            </>
                        )}
                    </div>

                    {paymentReport && <p className="cr-help">The date range filters payment dates. A specific document ID avoids loading histories for many documents.</p>}
                    {financialReport && <p className="cr-help">Monthly groups use invoice issue dates and sale/purchase confirmation dates. Balances are current, not period cash flow.</p>}
                    {!canFinance && <p className="cr-help">Operational reports only. Financial amounts and supplier-payment reports require management access.</p>}
                    {validationError && <p className="cr-error" role="alert">{validationError}</p>}

                    <div className="cr-actions">
                        <button className="cr-primary" type="submit" disabled={!changed && query.isFetching}>
                            <RefreshCw size={16} aria-hidden="true" />
                            {!changed && query.isFetching ? "Generating…" : "Generate report"}
                        </button>
                        <button type="button" className="cr-secondary" onClick={() => {
                            setDraft(defaultReportFilters(draft.kind));
                            setApplied(null);
                            setPageIndex(0);
                            setValidationError("");
                            setExportError("");
                        }}>Reset filters</button>
                    </div>
                </form>
            </div>

            {changed && <div className="cr-panel cr-empty" role="status">Select filters and generate a report.</div>}

            {!changed && query.isPending && <div className="cr-panel cr-empty" role="status">Loading all matching document pages…</div>}

            {!changed && query.isError && (
                <div className="cr-panel cr-error" role="alert">
                    <strong>Unable to generate report</strong>
                    <p>{errorMessage(query.error)}</p>
                    <button type="button" className="cr-secondary" onClick={() => void query.refetch()}>Retry</button>
                </div>
            )}

            {report && (
                <article className="cr-panel cr-results">
                    <header className="cr-results-header">
                        <div>
                            <h2>{REPORT_LABELS[report.kind]}</h2>
                            <p>{report.description}</p>
                            <p className="cr-help">
                                {report.rows.length.toLocaleString("en-US")} records · {applied?.from} to {applied?.to}
                                {query.isFetching ? " · Refreshing…" : ""}
                            </p>
                        </div>
                        {canExport && (
                            <div className="cr-actions">
                                <button type="button" className="cr-secondary" disabled={!exportEnabled} onClick={() => exportAll("csv")}>
                                    <Download size={16} aria-hidden="true" /> Export CSV
                                </button>
                                <button type="button" className="cr-primary" disabled={!exportEnabled} onClick={() => exportAll("xlsx")}>
                                    <FileSpreadsheet size={16} aria-hidden="true" /> Export Excel
                                </button>
                            </div>
                        )}
                    </header>
                    {exportError && <p className="cr-error" role="alert">{exportError}</p>}
                    <ReportTable report={report} pageIndex={pageIndex} pageSize={pageSize}
                        onPageChange={setPageIndex} onPageSizeChange={size => {
                            setPageSize(size);
                            setPageIndex(0);
                        }} />
                    {canExport && report.rows.length > 0 && (
                        <p className="cr-help">Exports contain all filtered records, not just the displayed page. Blank cells indicate unavailable values.</p>
                    )}
                </article>
            )}
        </section>
    );
}
