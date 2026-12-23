import {
    useEffect,
    useRef,
    useState,
} from "react";

import type {
    SalesOrderRequest,
    SalesOrderResponse,
} from "../../../types/commercial";

import type {
    SalesOrderSearchParams,
} from "../../../api/commercial";

import {
    useSalesOrders,
    useCreateSalesOrder,
    useUpdateSalesOrder,
    useConfirmSalesOrder,
    useCancelSalesOrder,
    getCommercialErrorMessage,
} from "../../../hooks/commercial";

import {
    SalesOrderFilters,
    EMPTY_SALES_FILTERS,
} from "../components/SalesOrderFilters";

import type {
    SalesFilters,
} from "../components/SalesOrderFilters";

import {
    SalesOrderTable,
} from "../components/SalesOrderTable";

import {
    SalesOrderForm,
} from "../components/SalesOrderForm";

import {
    SalesOrderDetails,
} from "../components/SalesOrderDetails";

import {
    canModifySale,
} from "../utils/salesValidation";

import type {
    SalesOption,
    SalesStockOption,
} from "../utils/salesValidation";

import "../sales-orders.css";

interface Props {
    canAccess: boolean;
    canManage: boolean;
    currentUserId: number;

    customers: SalesOption[];
    warehouses: SalesOption[];
    products: SalesOption[];

    stocksByWarehouse?: Record<
        number,
        SalesStockOption[]
    >;

    lookupsLoading?: boolean;
    lookupsError?: string;

    onInvoice?: (id: number) => void;
    initialSaleId?: number;
    onViewSale?: (id: number) => void;
    onCloseSale?: () => void;
}

export default function SalesOrdersPage({
                                            canAccess,
                                            canManage,
                                            currentUserId,
                                            customers,
                                            warehouses,
                                            products,
                                            stocksByWarehouse = {},
                                            lookupsLoading = false,
                                            lookupsError,
                                            onInvoice,
                                            initialSaleId,
                                            onViewSale,
                                            onCloseSale,
                                        }: Props) {
    const actionLock = useRef(false);

    const [filters, setFilters] =
        useState<SalesFilters>({
            ...EMPTY_SALES_FILTERS,
        });

    const [keyword, setKeyword] =
        useState("");

    const [page, setPage] =
        useState(0);

    const [size, setSize] =
        useState(20);

    const [formOpen, setFormOpen] =
        useState(false);

    const [selectedSale, setSelectedSale] =
        useState<SalesOrderResponse | null>(null);

    const [detailId, setDetailId] =
        useState<number | null>(initialSaleId ?? null);

    const [message, setMessage] =
        useState("");

    const [error, setError] =
        useState("");

    useEffect(() => {
        const timeout = window.setTimeout(() => {
            setKeyword(filters.keyword.trim());
            setPage(0);
        }, 350);

        return () =>
            window.clearTimeout(timeout);
    }, [filters.keyword]);

    useEffect(() => {
        setFormOpen(false);
        setSelectedSale(null);
        setMessage("");
        setError("");
    }, [currentUserId, canAccess, canManage]);

    useEffect(() => {
        setDetailId(canAccess ? initialSaleId ?? null : null);
    }, [initialSaleId, canAccess, currentUserId, canManage]);

    const params: SalesOrderSearchParams = {
        keyword: keyword || undefined,
        status: filters.status || undefined,
        customerId:
            filters.customerId || undefined,
        warehouseId:
            filters.warehouseId || undefined,
        page,
        size,
    };

    const query = useSalesOrders(
        params,
        canAccess
    );

    const draftQuery = useSalesOrders(
        {
            page: 0,
            size: 1,
            status: "DRAFT",
        },
        canAccess
    );

    const confirmedQuery = useSalesOrders(
        {
            page: 0,
            size: 1,
            status: "CONFIRMED",
        },
        canAccess
    );

    const cancelledQuery = useSalesOrders(
        {
            page: 0,
            size: 1,
            status: "CANCELLED",
        },
        canAccess
    );

    const createMutation =
        useCreateSalesOrder();

    const updateMutation =
        useUpdateSalesOrder();

    const confirmMutation =
        useConfirmSalesOrder();

    const cancelMutation =
        useCancelSalesOrder();

    const busy =
        createMutation.isPending ||
        updateMutation.isPending ||
        confirmMutation.isPending ||
        cancelMutation.isPending;

    const result = query.data;

    useEffect(() => {
        if (
            result &&
            !query.isPlaceholderData &&
            page >= result.totalPages &&
            page > 0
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

    function findSale(
        id: number
    ): SalesOrderResponse | undefined {
        return result?.content.find(
            (sale) => sale.id === id
        );
    }

    function isEditable(
        sale: SalesOrderResponse
    ): boolean {
        return (
            canAccess &&
            canModifySale(
                sale,
                canManage,
                currentUserId
            )
        );
    }

    function openCreate() {
        if (!canAccess || busy || lookupsLoading || lookupsError) return;

        setSelectedSale(null);
        setError("");
        setMessage("");
        setFormOpen(true);
    }

    function openEdit(id: number) {
        const sale = findSale(id);

        if (
            !sale ||
            !isEditable(sale) ||
            busy ||
            lookupsLoading ||
            Boolean(lookupsError)
        ) {
            return;
        }

        setSelectedSale(sale);
        setError("");
        setMessage("");
        setFormOpen(true);
    }

    function closeForm() {
        setFormOpen(false);
        setSelectedSale(null);
    }

    async function handleSave(
        request: SalesOrderRequest
    ) {
        if (!canAccess) {
            throw new Error(
                "Insufficient permissions."
            );
        }

        if (selectedSale) {
            if (!isEditable(selectedSale)) {
                throw new Error(
                    "This sales order cannot be edited."
                );
            }

            await updateMutation.mutateAsync({
                id: selectedSale.id,
                request,
            });

            setMessage(
                "Sales order updated successfully."
            );
        } else {
            await createMutation.mutateAsync(
                request
            );

            setMessage(
                "Sales order created successfully."
            );
        }

        closeForm();
    }

    async function handleConfirm(id: number) {
        const sale = findSale(id);

        if (
            !sale ||
            !isEditable(sale) ||
            busy ||
            actionLock.current
        ) {
            return;
        }

        const confirmed = window.confirm(
            `Confirm ${sale.reference}? ` +
            "Inventory will be deducted and " +
            "an invoice will be issued."
        );

        if (!confirmed) return;

        actionLock.current = true;

        setError("");
        setMessage("");

        try {
            const confirmedSale =
                await confirmMutation.mutateAsync(id);

            setMessage(
                confirmedSale.invoiceId != null
                    ? `Sale confirmed. Invoice #${confirmedSale.invoiceId} issued.`
                    : "Sales order confirmed."
            );

            setDetailId(confirmedSale.id);
            onViewSale?.(confirmedSale.id);

        } catch (error) {
            setError(
                getCommercialErrorMessage(error) +
                " Refresh the order before retrying."
            );

            await query.refetch();

        } finally {
            actionLock.current = false;
        }
    }

    async function handleCancel(id: number) {
        const sale = findSale(id);

        if (
            !sale ||
            !isEditable(sale) ||
            busy ||
            actionLock.current
        ) {
            return;
        }

        if (
            !window.confirm(
                `Cancel ${sale.reference}?`
            )
        ) {
            return;
        }

        actionLock.current = true;

        setError("");
        setMessage("");

        try {
            await cancelMutation.mutateAsync(id);

            setMessage(
                "Sales order cancelled successfully."
            );
        } catch (error) {
            setError(
                getCommercialErrorMessage(error)
            );

            await query.refetch();
        } finally {
            actionLock.current = false;
        }
    }

    if (!canAccess) {
        return (
            <section className="so-page">
                <div className="so-empty">
                    <h2>Access denied</h2>

                    <p>
                        You do not have permission
                        to access sales orders.
                    </p>
                </div>
            </section>
        );
    }

    return (
        <section className="so-page">
            <header className="so-header">
                <div>
                    <h1>Sales Orders</h1>

                    <p>
                        Manage customer orders and sales.
                    </p>
                </div>

                <button
                    type="button"
                    className="so-primary"
                    disabled={
                        busy ||
                        lookupsLoading ||
                        Boolean(lookupsError)
                    }
                    onClick={openCreate}
                >
                    + New sale
                </button>
            </header>

            <div className="so-stats">
                <article className="so-stat">
                    <span>Draft orders</span>

                    <strong>
                        {draftQuery.data?.totalElements ?? "—"}
                    </strong>
                </article>

                <article className="so-stat">
                    <span>Confirmed orders</span>

                    <strong className="so-text-success">
                        {confirmedQuery.data?.totalElements ?? "—"}
                    </strong>
                </article>

                <article className="so-stat">
                    <span>Cancelled orders</span>

                    <strong>
                        {cancelledQuery.data?.totalElements ?? "—"}
                    </strong>
                </article>
            </div>

            {message && (
                <div
                    className="so-alert so-alert-success"
                    role="status"
                >
                    {message}
                </div>
            )}

            {(error || lookupsError) && (
                <div
                    className="so-alert so-alert-error"
                    role="alert"
                >
                    {error || lookupsError}
                </div>
            )}

            <section className="so-panel">
                <SalesOrderFilters
                    filters={filters}
                    customers={customers}
                    warehouses={warehouses}
                    onChange={(next) => {
                        setFilters(next);
                        setPage(0);
                    }}
                />

                {query.isPending && (
                    <div className="so-empty">
                        Loading sales orders...
                    </div>
                )}

                {query.isError && (
                    <div className="so-empty">
                        <p className="so-error">
                            {getCommercialErrorMessage(
                                query.error
                            )}
                        </p>

                        <button
                            type="button"
                            onClick={() => query.refetch()}
                        >
                            Retry
                        </button>
                    </div>
                )}

                {result && !query.isError && (
                    <>
                        {query.isFetching && (
                            <p className="so-muted">
                                Refreshing sales orders...
                            </p>
                        )}

                        <SalesOrderTable
                            sales={result.content}
                            customers={customers}
                            warehouses={warehouses}
                            currentUserId={currentUserId}
                            canManage={canManage}
                            busy={
                                busy ||
                                query.isPlaceholderData
                            }
                            onView={(id) => {
                                setDetailId(id);
                                onViewSale?.(id);
                            }}
                            onEdit={openEdit}
                            onConfirm={handleConfirm}
                            onCancel={handleCancel}
                            onInvoice={onInvoice}
                        />

                        <footer className="so-footer">
                            <span>
                                {result.totalElements}
                                {" orders"}
                            </span>

                            <select
                                aria-label="Orders per page"
                                value={size}
                                onChange={(event) => {
                                    setSize(
                                        Number(event.target.value)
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

                            <span>
                                Page{" "}
                                {result.totalPages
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
            </section>

            {formOpen && (
                <SalesOrderForm
                    key={selectedSale?.id ?? "new"}
                    sale={selectedSale}
                    customers={customers}
                    warehouses={warehouses}
                    products={products}
                    stocksByWarehouse={
                        stocksByWarehouse
                    }
                    onSubmit={handleSave}
                    onClose={closeForm}
                />
            )}

            {detailId !== null && (
                <SalesOrderDetails
                    key={detailId}
                    id={detailId}
                    canManage={canManage}
                    onClose={() => {
                        setDetailId(null);
                        onCloseSale?.();
                    }}
                    onInvoice={onInvoice}
                />
            )}
        </section>
    );
}
