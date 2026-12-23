import {
    useEffect,
    useState,
} from "react";

import type {
    InvoiceSearchParams,
} from "../../../api/commercial";

import {
    useInvoices,
    getCommercialErrorMessage,
} from "../../../hooks/commercial";

import {
    InvoiceFilters,
    EMPTY_INVOICE_FILTERS,
} from "../components/InvoiceFilters";

import type {
    InvoiceFilterValues,
} from "../components/InvoiceFilters";

import {
    InvoiceTable,
} from "../components/InvoiceTable";

import {
    InvoiceDetails,
} from "../components/InvoiceDetails";

import {
    formatInvoiceMoney,
} from "../utils/invoiceUtils";

import type {
    InvoiceOption,
} from "../utils/invoiceUtils";

import "../invoices.css";

interface Props {
    canAccess: boolean;

    customers: InvoiceOption[];
    warehouses: InvoiceOption[];

    initialInvoiceId?: number;

    onPayment?: (id: number) => void;
    onSale?: (id: number) => void;
    onViewInvoice?: (id: number) => void;
    onCloseInvoice?: () => void;
}

export default function InvoicesPage({
                                         canAccess,
                                         customers,
                                         warehouses,
                                         initialInvoiceId,
                                         onPayment,
                                         onSale,
                                         onViewInvoice,
                                         onCloseInvoice,
                                     }: Props) {
    const [filters, setFilters] =
        useState<InvoiceFilterValues>({
            ...EMPTY_INVOICE_FILTERS,
        });

    const [keyword, setKeyword] =
        useState("");

    const [page, setPage] =
        useState(0);

    const [size, setSize] =
        useState(20);

    const [detailId, setDetailId] =
        useState<number | null>(
            initialInvoiceId ?? null
        );

    useEffect(() => {
        const timeout = window.setTimeout(() => {
            setKeyword(filters.keyword.trim());
            setPage(0);
        }, 350);

        return () =>
            window.clearTimeout(timeout);
    }, [filters.keyword]);

    useEffect(() => {
        if (!canAccess) {
            setDetailId(null);
        }
    }, [canAccess]);

    useEffect(() => {
        setDetailId(
            initialInvoiceId != null &&
            Number.isSafeInteger(initialInvoiceId) &&
            initialInvoiceId > 0
                ? initialInvoiceId
                : null
        );
    }, [initialInvoiceId]);

    const params: InvoiceSearchParams = {
        page,
        size,

        ...(keyword
            ? { keyword }
            : {}),

        ...(filters.customerId > 0
            ? {
                customerId: filters.customerId,
            }
            : {}),

        ...(filters.warehouseId > 0
            ? {
                warehouseId: filters.warehouseId,
            }
            : {}),
    };

    const query = useInvoices(
        params,
        canAccess
    );

    const result = query.data;

    useEffect(() => {
        if (
            result &&
            !query.isPlaceholderData &&
            page > 0 &&
            page >= result.totalPages
        ) {
            setPage(
                Math.max(
                    0,
                    result.totalPages - 1
                )
            );
        }
    }, [
        result,
        page,
        query.isPlaceholderData,
    ]);

    const pageTotals = (
        result?.content ?? []
    ).reduce(
        (totals, invoice) => ({
            invoiced:
                totals.invoiced +
                invoice.totalTtc,

            paid:
                totals.paid +
                invoice.paidAmount,

            remaining:
                totals.remaining +
                invoice.remainingAmount,
        }),
        {
            invoiced: 0,
            paid: 0,
            remaining: 0,
        }
    );

    const showTotals =
        result !== undefined &&
        !query.isError &&
        !query.isPlaceholderData;

    if (!canAccess) {
        return (
            <section className="inv-page">
                <div className="inv-empty">
                    <h2>Access denied</h2>

                    <p>
                        You do not have permission
                        to access invoices.
                    </p>
                </div>
            </section>
        );
    }

    return (
        <section className="inv-page">
            <header className="inv-header">
                <div>
                    <h1>Invoices</h1>

                    <p>
                        Manage issued invoices
                        and payment balances.
                    </p>
                </div>

                <button
                    type="button"
                    disabled={query.isFetching}
                    onClick={() =>
                        query.refetch()
                    }
                >
                    Refresh
                </button>
            </header>

            <div className="inv-stats">
                <article className="inv-stat">
                    <span>Total invoices</span>

                    <strong>
                        {showTotals
                            ? result.totalElements
                            : "—"}
                    </strong>

                    <small>
                        Matching current filters
                    </small>
                </article>

                <article className="inv-stat">
                    <span>Invoiced amount</span>

                    <strong>
                        {showTotals
                            ? formatInvoiceMoney(
                                pageTotals.invoiced
                            )
                            : "—"}
                    </strong>

                    <small>Current page</small>
                </article>

                <article className="inv-stat">
                    <span>Paid amount</span>

                    <strong className="inv-success">
                        {showTotals
                            ? formatInvoiceMoney(
                                pageTotals.paid
                            )
                            : "—"}
                    </strong>

                    <small>Current page</small>
                </article>

                <article className="inv-stat">
                    <span>Outstanding amount</span>

                    <strong className="inv-warning">
                        {showTotals
                            ? formatInvoiceMoney(
                                pageTotals.remaining
                            )
                            : "—"}
                    </strong>

                    <small>Current page</small>
                </article>
            </div>

            <section className="inv-panel">
                <InvoiceFilters
                    filters={filters}
                    customers={customers}
                    warehouses={warehouses}
                    onChange={(next) => {
                        setFilters(next);
                        setPage(0);
                    }}
                />

                {query.isPending && (
                    <div className="inv-empty">
                        Loading invoices...
                    </div>
                )}

                {query.isError && (
                    <div className="inv-empty">
                        <p
                            className="inv-error"
                            role="alert"
                        >
                            {getCommercialErrorMessage(
                                query.error
                            )}
                        </p>

                        <button
                            type="button"
                            onClick={() =>
                                query.refetch()
                            }
                        >
                            Retry
                        </button>
                    </div>
                )}

                {result && !query.isError && (
                    <>
                        {query.isFetching && (
                            <p className="inv-refreshing">
                                Refreshing invoices...
                            </p>
                        )}

                        <InvoiceTable
                            invoices={result.content}
                            busy={
                                query.isPlaceholderData
                            }
                            onView={(id) => {
                                setDetailId(id);
                                onViewInvoice?.(id);
                            }}
                            {...(
                                onPayment
                                    ? { onPayment }
                                    : {}
                            )}
                        />

                        <footer className="inv-footer">
                            <span>
                                {result.totalElements}
                                {" invoices"}
                            </span>

                            <select
                                aria-label="Invoices per page"
                                value={size}
                                onChange={(event) => {
                                    setSize(
                                        Number(
                                            event.target.value
                                        )
                                    );

                                    setPage(0);
                                }}
                            >
                                <option value={10}>
                                    10 / page
                                </option>

                                <option value={20}>
                                    20 / page
                                </option>

                                <option value={50}>
                                    50 / page
                                </option>

                                <option value={100}>
                                    100 / page
                                </option>
                            </select>

                            <button
                                type="button"
                                disabled={
                                    page === 0 ||
                                    query.isPlaceholderData
                                }
                                onClick={() =>
                                    setPage((previous) =>
                                        Math.max(
                                            0,
                                            previous - 1
                                        )
                                    )
                                }
                            >
                                Previous
                            </button>

                            <span>
                                Page{" "}
                                {result.totalPages > 0
                                    ? page + 1
                                    : 0}
                                {" / "}
                                {result.totalPages}
                            </span>

                            <button
                                type="button"
                                disabled={
                                    page + 1 >=
                                    result.totalPages ||
                                    query.isPlaceholderData
                                }
                                onClick={() =>
                                    setPage((previous) =>
                                        previous + 1
                                    )
                                }
                            >
                                Next
                            </button>
                        </footer>
                    </>
                )}
            </section>

            {detailId !== null &&
                Number.isSafeInteger(detailId) &&
                detailId > 0 && (
                    <InvoiceDetails
                        key={detailId}
                        id={detailId}
                        onClose={() => {
                            setDetailId(null);
                            onCloseInvoice?.();
                        }}
                        {...(
                            onPayment
                                ? { onPayment }
                                : {}
                        )}
                        {...(
                            onSale
                                ? { onSale }
                                : {}
                        )}
                    />
                )}
        </section>
    );
}
