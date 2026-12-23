import {
    useEffect,
    useState,
} from "react";

import {
    useInvoices,
    usePurchaseOrders,
    getCommercialErrorMessage,
} from "../../../hooks/commercial";

import {
    parseCustomerSnapshot,
} from "../../invoices";

import {
    InvoicePaymentsPanel,
} from "../components/InvoicePaymentsPanel";

import {
    PurchasePaymentsPanel,
} from "../components/PurchasePaymentsPanel";

import {
    formatPaymentMoney,
} from "../utils/paymentCalculations";

import type {
    PaymentTarget,
} from "../utils/paymentCalculations";

import "../payments.css";

interface Props {
    canAccess: boolean;
    canManage: boolean;
    scope: string;
    initialTarget?: PaymentTarget;
    initialTargetId?: number;
    onTargetChange?: (target: PaymentTarget) => void;
    onDocumentSelect?: (target: PaymentTarget, id: number) => void;
}

export default function PaymentsPage({
                                         canAccess,
                                         canManage,
                                         scope,
                                         initialTarget = "INVOICE",
                                         initialTargetId,
                                         onTargetChange,
                                         onDocumentSelect,
                                     }: Props) {
    const [target, setTarget] =
        useState<PaymentTarget>(
            initialTarget === "PURCHASE" &&
            !canManage
                ? "INVOICE"
                : initialTarget
        );

    const [selectedId, setSelectedId] =
        useState<number | null>(null);

    const [keyword, setKeyword] =
        useState("");

    const [
        debouncedKeyword,
        setDebouncedKeyword,
    ] = useState("");

    const [page, setPage] =
        useState(0);

    const effectiveTarget =
        target === "PURCHASE" && !canManage
            ? "INVOICE"
            : target;

    const enabled =
        canAccess &&
        scope.trim().length > 0;

    // INITIAL DOCUMENT SELECTION

    useEffect(() => {
        const allowed =
            initialTarget !== "PURCHASE" ||
            canManage;

        setTarget(
            allowed
                ? initialTarget
                : "INVOICE"
        );

        setSelectedId(
            allowed &&
            initialTargetId != null &&
            Number.isSafeInteger(
                initialTargetId
            ) &&
            initialTargetId > 0
                ? initialTargetId
                : null
        );

    }, [
        initialTarget,
        initialTargetId,
        canManage,
        scope,
    ]);

    // Reset the list only when the category or session changes, not when
    // selecting another document inside the same category.
    useEffect(() => {
        setKeyword("");
        setDebouncedKeyword("");
        setPage(0);
    }, [initialTarget, scope, canManage]);

    // SEARCH DEBOUNCE

    useEffect(() => {
        const timeout = window.setTimeout(
            () => {
                setDebouncedKeyword(
                    keyword.trim()
                );

                setPage(0);
            },
            350
        );

        return () =>
            window.clearTimeout(timeout);

    }, [keyword]);

    // QUERY PARAMETERS

    const params = {
        page,
        size: 20,

        ...(debouncedKeyword
            ? { keyword: debouncedKeyword }
            : {}),
    };

    // CUSTOMER INVOICES

    const invoiceQuery = useInvoices(
        params,
        enabled &&
        effectiveTarget === "INVOICE"
    );

    // SUPPLIER PURCHASE ORDERS

    const purchaseQuery = usePurchaseOrders(
        params,
        enabled &&
        canManage &&
        effectiveTarget === "PURCHASE"
    );

    const query =
        effectiveTarget === "INVOICE"
            ? invoiceQuery
            : purchaseQuery;

    const result = query.data;

    // PAGINATION CORRECTION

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

    // SWITCH PAYMENT CATEGORY

    function changeTarget(
        next: PaymentTarget
    ) {
        if (
            next === "PURCHASE" &&
            !canManage
        ) {
            return;
        }

        if (next === target) {
            return;
        }

        setTarget(next);
        setSelectedId(null);
        onTargetChange?.(next);
        setKeyword("");
        setDebouncedKeyword("");
        setPage(0);
    }

    // ACCESS CONTROL

    if (!enabled) {
        return (
            <section className="pay-page">
                <div className="pay-empty">
                    <h2>Access denied</h2>

                    <p>
                        An authorized user session
                        is required.
                    </p>
                </div>
            </section>
        );
    }

    return (
        <section className="pay-page">

            {/* PAGE HEADER */}

            <header className="pay-header">
                <div>
                    <h1>Payments Management</h1>

                    <p>
                        Customer receipts and
                        supplier payments.
                    </p>
                </div>
            </header>

            {/* PAYMENT TABS */}

            <nav
                className="pay-tabs"
                aria-label="Payment categories"
            >
                <button
                    type="button"
                    className={
                        effectiveTarget === "INVOICE"
                            ? "pay-tab-active"
                            : ""
                    }
                    aria-pressed={
                        effectiveTarget === "INVOICE"
                    }
                    onClick={() =>
                        changeTarget("INVOICE")
                    }
                >
                    Customer payments
                </button>

                {canManage && (
                    <button
                        type="button"
                        className={
                            effectiveTarget === "PURCHASE"
                                ? "pay-tab-active"
                                : ""
                        }
                        aria-pressed={
                            effectiveTarget === "PURCHASE"
                        }
                        onClick={() =>
                            changeTarget("PURCHASE")
                        }
                    >
                        Supplier payments
                    </button>
                )}
            </nav>

            <div className="pay-layout">

                {/* DOCUMENT SELECTOR */}

                <aside className="pay-panel">
                    <h3>
                        {effectiveTarget === "INVOICE"
                            ? "Select invoice"
                            : "Select purchase order"}
                    </h3>

                    <input
                        type="search"
                        className="pay-search"
                        maxLength={100}
                        aria-label="Search documents"
                        placeholder="Search documents..."
                        value={keyword}
                        onChange={(event) => {
                            setKeyword(
                                event.target.value
                            );

                            setPage(0);
                        }}
                    />

                    {/* LOADING */}

                    {query.isPending && (
                        <p>
                            Loading documents...
                        </p>
                    )}

                    {/* ERROR */}

                    {query.isError && (
                        <>
                            <p
                                className="pay-error"
                                role="alert"
                            >
                                {getCommercialErrorMessage(
                                    query.error
                                )}
                            </p>

                            <button
                                type="button"
                                onClick={() => {
                                    void query.refetch();
                                }}
                            >
                                Retry
                            </button>
                        </>
                    )}

                    {/* DOCUMENT LIST */}

                    {result && !query.isError && (
                        <>
                            <div className="pay-documents">

                                {/* INVOICE LIST */}

                                {effectiveTarget === "INVOICE" &&
                                    invoiceQuery.data?.content.map(
                                        (invoice) => {
                                            const customer =
                                                parseCustomerSnapshot(
                                                    invoice.customerSnapshot
                                                );

                                            return (
                                                <button
                                                    type="button"
                                                    key={invoice.id}
                                                    className={
                                                        selectedId === invoice.id
                                                            ? "pay-document-active"
                                                            : ""
                                                    }
                                                    disabled={
                                                        query.isPlaceholderData
                                                    }
                                                    onClick={() => {
                                                        setSelectedId(invoice.id);
                                                        onDocumentSelect?.("INVOICE", invoice.id);
                                                    }}
                                                >
                                                    <strong>
                                                        {
                                                            invoice.invoiceNumber
                                                        }
                                                    </strong>

                                                    <small>
                                                        {
                                                            customer?.name ??
                                                            "Unavailable"
                                                        }
                                                    </small>

                                                    <small>
                                                        Total:{" "}
                                                        {formatPaymentMoney(
                                                            invoice.totalTtc
                                                        )}
                                                    </small>

                                                    <small>
                                                        Remaining:{" "}
                                                        {formatPaymentMoney(
                                                            invoice.remainingAmount
                                                        )}
                                                    </small>

                                                    <small>
                                                        {invoice.paymentStatus.replace(
                                                            /_/g,
                                                            " "
                                                        )}
                                                    </small>
                                                </button>
                                            );
                                        }
                                    )}

                                {/* PURCHASE ORDER LIST */}

                                {effectiveTarget === "PURCHASE" &&
                                    canManage &&
                                    purchaseQuery.data?.content.map(
                                        (purchase) => (
                                            <button
                                                type="button"
                                                key={purchase.id}
                                                className={
                                                    selectedId === purchase.id
                                                        ? "pay-document-active"
                                                        : ""
                                                }
                                                disabled={
                                                    query.isPlaceholderData
                                                }
                                                onClick={() => {
                                                    setSelectedId(purchase.id);
                                                    onDocumentSelect?.("PURCHASE", purchase.id);
                                                }}
                                            >
                                                <strong>
                                                    {
                                                        purchase.reference
                                                    }
                                                </strong>

                                                <small>
                                                    Supplier #
                                                    {
                                                        purchase.supplierId
                                                    }
                                                </small>

                                                <small>
                                                    Warehouse #
                                                    {
                                                        purchase.warehouseId
                                                    }
                                                </small>

                                                <small>
                                                    Total:{" "}
                                                    {formatPaymentMoney(
                                                        purchase.totalTtc
                                                    )}
                                                </small>

                                                <small>
                                                    {purchase.status.replace(
                                                        /_/g,
                                                        " "
                                                    )}
                                                </small>
                                            </button>
                                        )
                                    )}

                                {result.content.length === 0 && (
                                    <p className="pay-muted">
                                        No documents found.
                                    </p>
                                )}
                            </div>

                            {/* PAGINATION */}

                            <footer className="pay-pagination">
                                <button
                                    type="button"
                                    disabled={
                                        page === 0 ||
                                        query.isPlaceholderData
                                    }
                                    onClick={() =>
                                        setPage(
                                            (previous) =>
                                                Math.max(
                                                    0,
                                                    previous - 1
                                                )
                                        )
                                    }
                                >
                                    Previous
                                </button>

                                <small>
                                    {result.totalPages > 0
                                        ? page + 1
                                        : 0}

                                    {" / "}

                                    {result.totalPages}
                                </small>

                                <button
                                    type="button"
                                    disabled={
                                        page + 1 >=
                                        result.totalPages ||
                                        query.isPlaceholderData
                                    }
                                    onClick={() =>
                                        setPage(
                                            (previous) =>
                                                previous + 1
                                        )
                                    }
                                >
                                    Next
                                </button>
                            </footer>
                        </>
                    )}
                </aside>

                {/* PAYMENT CONTENT */}

                <main className="pay-content">
                    {selectedId === null ? (
                        <div className="pay-empty">
                            <h3>
                                No document selected
                            </h3>

                            <p>
                                Select a document to
                                view and record payments.
                            </p>
                        </div>
                    ) : (
                        <>
                            {/* CUSTOMER PAYMENT PANEL */}

                            {effectiveTarget === "INVOICE" &&
                                target === "INVOICE" && (
                                    <InvoicePaymentsPanel
                                        key={
                                            `${scope}:invoice:${selectedId}`
                                        }
                                        invoiceId={selectedId}
                                        scope={scope}
                                        canManage={canManage}
                                    />
                                )}

                            {/* SUPPLIER PAYMENT PANEL */}

                            {effectiveTarget === "PURCHASE" &&
                                canManage && (
                                    <PurchasePaymentsPanel
                                        key={
                                            `${scope}:purchase:${selectedId}`
                                        }
                                        purchaseId={selectedId}
                                        scope={scope}
                                        canManage={canManage}
                                    />
                                )}
                        </>
                    )}
                </main>
            </div>
        </section>
    );
}
