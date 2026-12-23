import {
    useEffect,
    useState,
} from "react";

import type {
    CustomerRequest,
    CustomerResponse,
} from "../../../types/commercial";

import type {
    CustomerSearchParams,
} from "../../../api/commercial";

import {
    useCustomers,
    useCreateCustomer,
    useUpdateCustomer,
    useArchiveCustomer,
    useRestoreCustomer,
    getCommercialErrorMessage,
} from "../../../hooks/commercial";

import {
    CustomerFilters,
} from "../components/CustomerFilters";

import type {
    CustomerStatusFilter,
} from "../components/CustomerFilters";

import {
    CustomerTable,
} from "../components/CustomerTable";

import {
    CustomerForm,
} from "../components/CustomerForm";

import "../customers.css";

interface CustomersPageProps {
    canManage: boolean;
}

export default function CustomersPage({
                                          canManage,
                                      }: CustomersPageProps) {
    const [keyword, setKeyword] =
        useState("");

    const [debouncedKeyword, setDebouncedKeyword] =
        useState("");

    const [status, setStatus] =
        useState<CustomerStatusFilter>("ALL");

    const [page, setPage] =
        useState(0);

    const [size, setSize] =
        useState(20);

    const [formOpen, setFormOpen] =
        useState(false);

    const [selectedCustomer, setSelectedCustomer] =
        useState<CustomerResponse | null>(null);

    const [message, setMessage] =
        useState("");

    const [actionError, setActionError] =
        useState("");

    // ==========================================
    // DEBOUNCED SEARCH
    // ==========================================

    useEffect(() => {
        const timeout = window.setTimeout(() => {
            setDebouncedKeyword(keyword.trim());
            setPage(0);
        }, 350);

        return () => {
            window.clearTimeout(timeout);
        };
    }, [keyword]);

    // ==========================================
    // SEARCH PARAMETERS
    // ==========================================

    const params: CustomerSearchParams = {
        page,
        size,
        keyword: debouncedKeyword || undefined,

        active:
            status === "ALL"
                ? undefined
                : status === "ACTIVE",
    };

    // ==========================================
    // QUERIES
    // ==========================================

    const customersQuery = useCustomers(
        params,
        canManage
    );

    const totalQuery = useCustomers(
        { page: 0, size: 1 },
        canManage
    );

    const activeQuery = useCustomers(
        { page: 0, size: 1, active: true },
        canManage
    );

    const archivedQuery = useCustomers(
        { page: 0, size: 1, active: false },
        canManage
    );

    // ==========================================
    // MUTATIONS
    // ==========================================

    const createMutation = useCreateCustomer();

    const updateMutation = useUpdateCustomer();

    const archiveMutation = useArchiveCustomer();

    const restoreMutation = useRestoreCustomer();

    const busy =
        createMutation.isPending ||
        updateMutation.isPending ||
        archiveMutation.isPending ||
        restoreMutation.isPending;

    const result = customersQuery.data;

    const totalPages = result?.totalPages ?? 0;

    // ==========================================
    // PAGINATION CORRECTION
    // ==========================================

    useEffect(() => {
        if (
            result &&
            !customersQuery.isPlaceholderData &&
            page >= result.totalPages &&
            page > 0
        ) {
            setPage(
                Math.max(0, result.totalPages - 1)
            );
        }
    }, [
        result,
        page,
        customersQuery.isPlaceholderData,
    ]);

    // ==========================================
    // FORM ACTIONS
    // ==========================================

    function openCreateForm() {
        setSelectedCustomer(null);
        setActionError("");
        setMessage("");
        setFormOpen(true);
    }

    function openEditForm(
        customer: CustomerResponse
    ) {
        setSelectedCustomer(customer);
        setActionError("");
        setMessage("");
        setFormOpen(true);
    }

    function closeForm() {
        setFormOpen(false);
        setSelectedCustomer(null);
    }

    async function handleSave(
        request: CustomerRequest
    ) {
        if (!canManage) {
            throw new Error("Insufficient permissions.");
        }

        if (selectedCustomer) {
            await updateMutation.mutateAsync({
                id: selectedCustomer.id,
                request,
            });

            setMessage(
                "Customer updated successfully."
            );
        } else {
            await createMutation.mutateAsync(request);

            setMessage(
                "Customer created successfully."
            );
        }

        closeForm();
    }

    // ==========================================
    // ARCHIVE
    // ==========================================

    async function handleArchive(
        customer: CustomerResponse
    ) {
        if (!canManage || busy) {
            return;
        }

        const confirmed = window.confirm(
            `Archive customer "${customer.name}"?`
        );

        if (!confirmed) {
            return;
        }

        setMessage("");
        setActionError("");

        try {
            await archiveMutation.mutateAsync(
                customer.id
            );

            setMessage(
                "Customer archived successfully."
            );
        } catch (error) {
            setActionError(
                getCommercialErrorMessage(error)
            );
        }
    }

    // ==========================================
    // RESTORE
    // ==========================================

    async function handleRestore(
        customer: CustomerResponse
    ) {
        if (!canManage || busy) {
            return;
        }

        const confirmed = window.confirm(
            `Restore customer "${customer.name}"?`
        );

        if (!confirmed) {
            return;
        }

        setMessage("");
        setActionError("");

        try {
            await restoreMutation.mutateAsync(
                customer.id
            );

            setMessage(
                "Customer restored successfully."
            );
        } catch (error) {
            setActionError(
                getCommercialErrorMessage(error)
            );
        }
    }

    // ==========================================
    // ACCESS CONTROL
    // ==========================================

    if (!canManage) {
        return (
            <section className="customers-page">
                <div className="customer-empty">
                    <h2>Access denied</h2>

                    <p>
                        You do not have permission to manage
                        customers.
                    </p>
                </div>
            </section>
        );
    }

    // ==========================================
    // PAGE
    // ==========================================

    return (
        <section className="customers-page">
            <header className="customer-page-header">
                <div>
                    <h1>Customers</h1>

                    <p>
                        Manage your customer database.
                    </p>
                </div>

                <button
                    type="button"
                    className="customer-button customer-button-primary"
                    disabled={busy}
                    onClick={openCreateForm}
                >
                    + Add customer
                </button>
            </header>

            {/* STATISTICS */}

            <div className="customer-stats">
                <article className="customer-stat-card">
                    <span>Total customers</span>

                    <strong>
                        {totalQuery.data?.totalElements ?? "—"}
                    </strong>
                </article>

                <article className="customer-stat-card">
                    <span>Active customers</span>

                    <strong className="customer-text-success">
                        {activeQuery.data?.totalElements ?? "—"}
                    </strong>
                </article>

                <article className="customer-stat-card">
                    <span>Archived customers</span>

                    <strong>
                        {archivedQuery.data?.totalElements ?? "—"}
                    </strong>
                </article>
            </div>

            {/* MESSAGES */}

            {message && (
                <div
                    className="customer-alert customer-alert-success"
                    role="status"
                >
                    {message}

                    <button
                        type="button"
                        aria-label="Dismiss message"
                        onClick={() => setMessage("")}
                    >
                        ×
                    </button>
                </div>
            )}

            {actionError && (
                <div
                    className="customer-alert customer-alert-error"
                    role="alert"
                >
                    {actionError}

                    <button
                        type="button"
                        aria-label="Dismiss error"
                        onClick={() => setActionError("")}
                    >
                        ×
                    </button>
                </div>
            )}

            <div className="customer-panel">
                {/* FILTERS */}

                <CustomerFilters
                    keyword={keyword}
                    status={status}
                    onKeywordChange={setKeyword}
                    onStatusChange={(value) => {
                        setStatus(value);
                        setPage(0);
                    }}
                />

                {/* LOADING */}

                {customersQuery.isPending && (
                    <div
                        className="customer-loading"
                        role="status"
                    >
                        Loading customers...
                    </div>
                )}

                {/* ERROR */}

                {customersQuery.isError && (
                    <div className="customer-empty">
                        <h3>Unable to load customers</h3>

                        <p>
                            {getCommercialErrorMessage(
                                customersQuery.error
                            )}
                        </p>

                        <button
                            type="button"
                            className="customer-button customer-button-primary"
                            onClick={() =>
                                customersQuery.refetch()
                            }
                        >
                            Retry
                        </button>
                    </div>
                )}

                {/* TABLE */}

                {result && !customersQuery.isError && (
                    <>
                        {customersQuery.isFetching && (
                            <div
                                className="customer-refreshing"
                                role="status"
                            >
                                Refreshing customers...
                            </div>
                        )}

                        <CustomerTable
                            customers={result.content}
                            busy={
                                busy ||
                                customersQuery.isPlaceholderData
                            }
                            onEdit={openEditForm}
                            onArchive={handleArchive}
                            onRestore={handleRestore}
                        />

                        {/* PAGINATION */}

                        <footer className="customer-pagination">
              <span>
                {result.totalElements} customers
              </span>

                            <div className="customer-pagination-controls">
                                <select
                                    className="customer-input"
                                    aria-label="Customers per page"
                                    value={size}
                                    onChange={(event) => {
                                        setSize(
                                            Number(event.target.value)
                                        );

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
                                    className="customer-button customer-button-secondary"
                                    disabled={
                                        page === 0 ||
                                        customersQuery.isPlaceholderData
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
                  Page {totalPages === 0 ? 0 : page + 1}
                                    {" / "}
                                    {totalPages}
                </span>

                                <button
                                    type="button"
                                    className="customer-button customer-button-secondary"
                                    disabled={
                                        totalPages === 0 ||
                                        page + 1 >= totalPages ||
                                        customersQuery.isPlaceholderData
                                    }
                                    onClick={() =>
                                        setPage((previous) =>
                                            previous + 1
                                        )
                                    }
                                >
                                    Next
                                </button>
                            </div>
                        </footer>
                    </>
                )}
            </div>

            {/* CUSTOMER FORM */}

            {formOpen && (
                <CustomerForm
                    key={selectedCustomer?.id ?? "new"}
                    customer={selectedCustomer}
                    onSubmit={handleSave}
                    onClose={closeForm}
                />
            )}
        </section>
    );
}