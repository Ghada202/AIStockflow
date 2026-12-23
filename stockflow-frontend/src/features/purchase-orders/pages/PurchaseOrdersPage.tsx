import {
    useEffect,
    useState,
} from "react";

import type {
    PurchaseOrderRequest,
    PurchaseOrderResponse,
} from "../../../types/commercial";

import type {
    PurchaseOrderSearchParams,
} from "../../../api/commercial";

import {
    usePurchaseOrders,
    usePurchaseOrderSummaries,
    useCreatePurchaseOrder,
    useUpdatePurchaseOrder,
    useConfirmPurchaseOrder,
    useCancelPurchaseOrder,
    getCommercialErrorMessage,
} from "../../../hooks/commercial";

import {
    PurchaseOrderFilters,
    EMPTY_PURCHASE_FILTERS,
} from "../components/PurchaseOrderFilters";

import type {
    PurchaseOption,
    PurchaseFilters,
} from "../components/PurchaseOrderFilters";

import {
    PurchaseOrderTable,
} from "../components/PurchaseOrderTable";

import {
    PurchaseOrderForm,
} from "../components/PurchaseOrderForm";

import {
    PurchaseOrderDetails,
} from "../components/PurchaseOrderDetails";

import "../purchase-orders.css";

interface Props {
    canManage: boolean;
    suppliers: PurchaseOption[];
    warehouses: PurchaseOption[];
    products: PurchaseOption[];
    lookupsLoading?: boolean;
    lookupsError?: string;
    initialPurchaseId?: number;
    onViewPurchase?: (id: number) => void;
    onClosePurchase?: () => void;
}

export default function PurchaseOrdersPage({
                                               canManage,
                                               suppliers,
                                               warehouses,
                                               products,
                                               lookupsLoading = false,
                                               lookupsError,
                                               initialPurchaseId,
                                               onViewPurchase,
                                               onClosePurchase,
                                           }: Props) {
    const [filters, setFilters] =
        useState<PurchaseFilters>({
            ...EMPTY_PURCHASE_FILTERS,
        });

    const [keyword, setKeyword] =
        useState("");

    const [page, setPage] =
        useState(0);

    const [size, setSize] =
        useState(20);

    const [formOpen, setFormOpen] =
        useState(false);

    const [selectedPurchase, setSelectedPurchase] =
        useState<PurchaseOrderResponse | null>(null);

    const [detailId, setDetailId] =
        useState<number | null>(initialPurchaseId ?? null);

    useEffect(() => {
        setDetailId(initialPurchaseId ?? null);
    }, [initialPurchaseId]);

    const [message, setMessage] =
        useState("");

    const [error, setError] =
        useState("");

    useEffect(() => {
        const timeout = window.setTimeout(() => {
            setKeyword(filters.keyword.trim());
            setPage(0);
        }, 350);

        return () => window.clearTimeout(timeout);
    }, [filters.keyword]);

    useEffect(() => {
        if (!canManage) {
            setFormOpen(false);
            setSelectedPurchase(null);
        }
    }, [canManage]);

    const params: PurchaseOrderSearchParams = {
        keyword: keyword || undefined,
        status: filters.status || undefined,
        supplierId: filters.supplierId || undefined,
        warehouseId: filters.warehouseId || undefined,
        page,
        size,
    };

    const managementQuery =
        usePurchaseOrders(params, canManage);

    const summaryQuery =
        usePurchaseOrderSummaries(params, !canManage);

    const query = canManage
        ? managementQuery
        : summaryQuery;

    const result = query.data;

    const createMutation =
        useCreatePurchaseOrder();

    const updateMutation =
        useUpdatePurchaseOrder();

    const confirmMutation =
        useConfirmPurchaseOrder();

    const cancelMutation =
        useCancelPurchaseOrder();

    const busy =
        createMutation.isPending ||
        updateMutation.isPending ||
        confirmMutation.isPending ||
        cancelMutation.isPending;

    useEffect(() => {
        if (
            result &&
            !query.isPlaceholderData &&
            page >= result.totalPages &&
            page > 0
        ) {
            setPage(
                Math.max(0, result.totalPages - 1)
            );
        }
    }, [result, page, query.isPlaceholderData]);

    function openCreate() {
        if (!canManage || busy || lookupsLoading || lookupsError) return;

        setSelectedPurchase(null);
        setMessage("");
        setError("");
        setFormOpen(true);
    }

    function openEdit(id: number) {
        if (!canManage || busy || lookupsLoading || lookupsError) return;

        const purchase =
            managementQuery.data?.content.find(
                (item) => item.id === id
            );

        if (!purchase || purchase.status !== "DRAFT") {
            return;
        }

        setSelectedPurchase(purchase);
        setMessage("");
        setError("");
        setFormOpen(true);
    }

    async function handleSave(
        request: PurchaseOrderRequest
    ) {
        if (!canManage) {
            throw new Error("Insufficient permissions.");
        }

        if (selectedPurchase) {
            await updateMutation.mutateAsync({
                id: selectedPurchase.id,
                request,
            });

            setMessage("Purchase order updated.");
        } else {
            await createMutation.mutateAsync(request);

            setMessage("Purchase order created.");
        }

        setFormOpen(false);
        setSelectedPurchase(null);
    }

    async function handleConfirm(id: number) {
        if (!canManage || busy) return;

        if (
            !window.confirm(
                "Confirm this purchase order? Stock will not be increased until reception."
            )
        ) {
            return;
        }

        setMessage("");
        setError("");

        try {
            await confirmMutation.mutateAsync(id);

            setMessage("Purchase order confirmed.");
        } catch (error) {
            setError(getCommercialErrorMessage(error));
        }
    }

    async function handleCancel(id: number) {
        if (!canManage || busy) return;

        if (
            !window.confirm(
                "Cancel this purchase order?"
            )
        ) {
            return;
        }

        setMessage("");
        setError("");

        try {
            await cancelMutation.mutateAsync(id);

            setMessage("Purchase order cancelled.");
        } catch (error) {
            setError(getCommercialErrorMessage(error));
        }
    }

    return (
        <section className="po-page">
            <header className="po-header">
                <div>
                    <h1>Purchase Orders</h1>

                    <p>
                        Manage supplier orders and procurement.
                    </p>
                </div>

                {canManage && (
                    <button
                        type="button"
                        className="po-primary"
                        disabled={
                            busy ||
                            lookupsLoading ||
                            Boolean(lookupsError)
                        }
                        onClick={openCreate}
                    >
                        + New purchase
                    </button>
                )}
            </header>

            {message && (
                <p className="po-success" role="status">
                    {message}
                </p>
            )}

            {(error || lookupsError) && (
                <p className="po-error" role="alert">
                    {error || lookupsError}
                </p>
            )}

            <div className="po-panel">
                <PurchaseOrderFilters
                    filters={filters}
                    suppliers={suppliers}
                    warehouses={warehouses}
                    onChange={(next) => {
                        setFilters(next);
                        setPage(0);
                    }}
                />

                {query.isPending && (
                    <div className="po-empty">
                        Loading purchase orders...
                    </div>
                )}

                {query.isError && (
                    <div className="po-empty">
                        <p>
                            {getCommercialErrorMessage(query.error)}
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
                            <small>Refreshing orders...</small>
                        )}

                        <PurchaseOrderTable
                            purchases={result.content}
                            suppliers={suppliers}
                            warehouses={warehouses}
                            canManage={canManage}
                            busy={
                                busy || query.isPlaceholderData
                            }
                            onView={(id) => {
                                setDetailId(id);
                                onViewPurchase?.(id);
                            }}
                            onEdit={openEdit}
                            onConfirm={handleConfirm}
                            onCancel={handleCancel}
                        />

                        <footer className="po-footer">
              <span>
                {result.totalElements} orders
              </span>

                            <select
                                aria-label="Orders per page"
                                value={size}
                                onChange={(event) => {
                                    setSize(Number(event.target.value));
                                    setPage(0);
                                }}
                            >
                                <option value={10}>10 / page</option>
                                <option value={20}>20 / page</option>
                                <option value={50}>50 / page</option>
                                <option value={100}>100 / page</option>
                            </select>

                            <button
                                type="button"
                                disabled={
                                    page === 0 ||
                                    query.isPlaceholderData
                                }
                                onClick={() =>
                                    setPage((previous) =>
                                        Math.max(0, previous - 1)
                                    )
                                }
                            >
                                Previous
                            </button>

                            <span>
                Page{" "}
                                {result.totalPages ? page + 1 : 0}
                                {" / "}
                                {result.totalPages}
              </span>

                            <button
                                type="button"
                                disabled={
                                    page + 1 >= result.totalPages ||
                                    query.isPlaceholderData
                                }
                                onClick={() =>
                                    setPage((previous) => previous + 1)
                                }
                            >
                                Next
                            </button>
                        </footer>
                    </>
                )}
            </div>

            {canManage && formOpen && (
                <PurchaseOrderForm
                    key={selectedPurchase?.id ?? "new"}
                    purchase={selectedPurchase}
                    suppliers={suppliers}
                    warehouses={warehouses}
                    products={products}
                    onSubmit={handleSave}
                    onClose={() => {
                        setFormOpen(false);
                        setSelectedPurchase(null);
                    }}
                />
            )}

            {detailId !== null && (
                <PurchaseOrderDetails
                    key={detailId}
                    id={detailId}
                    canManage={canManage}
                    onClose={() => {
                        setDetailId(null);
                        onClosePurchase?.();
                    }}
                />
            )}
        </section>
    );
}
