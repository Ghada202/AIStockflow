import { lazy } from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";

import { useAuth } from "../context/Auth";
import { PERMISSIONS } from "../config/permissions";
import { getCommercialErrorMessage } from "../hooks/commercial";
import { useCommercialLookups } from "../hooks/commercial/useCommercialLookups";

import type { PaymentTarget } from "../features/payments/utils/paymentCalculations";

// Page modules load only when their authorized route actually renders.
const CustomersPage = lazy(() => import("../features/customers/pages/CustomersPage"));
const PurchaseOrdersPage = lazy(() => import("../features/purchase-orders/pages/PurchaseOrdersPage"));
const PurchaseReceiptsPage = lazy(() => import("../features/purchase-receipts/pages/PurchaseReceiptsPage"));
const SalesOrdersPage = lazy(() => import("../features/sales-orders/pages/SalesOrdersPage"));
const InvoicesPage = lazy(() => import("../features/invoices/pages/InvoicesPage"));
const PaymentsPage = lazy(() => import("../features/payments/pages/PaymentsPage"));
const CompanySettingsPage = lazy(() => import("../features/company-settings/pages/CompanySettingsPage"));

/**
 * undefined means list route. null means invalid URL param.
 */
function useDocumentId(): number | undefined | null {
    const { id } = useParams<{ id: string }>();

    if (id === undefined) return undefined;
    if (!/^[1-9]\d*$/.test(id)) return null;

    const value = Number(id);
    return Number.isSafeInteger(value) ? value : null;
}

function LookupFeedback({
    loading,
    error,
    retry,
}: {
    loading: boolean;
    error: unknown;
    retry: () => void;
}) {
    if (error) {
        return (
            <div role="alert" className="mb-4 rounded-lg border border-red-300 p-3">
                <p>{getCommercialErrorMessage(error)}</p>
                <button type="button" onClick={retry} className="underline">
                    Retry reference data
                </button>
            </div>
        );
    }

    if (loading) {
        return <p role="status" className="mb-3 text-sm">Loading reference data...</p>;
    }

    return null;
}

export function CustomersRoute() {
    const { can } = useAuth();

    if (!can(PERMISSIONS.CUSTOMER_MANAGE)) {
        return <Navigate to="/403" replace />;
    }

    return <CustomersPage canManage />;
}

export function PurchaseOrdersRoute() {
    const { can } = useAuth();
    const navigate = useNavigate();
    const id = useDocumentId();

    const canAccess = can(PERMISSIONS.PURCHASE_ORDER_VIEW);
    const canManage = can(PERMISSIONS.PURCHASE_ORDER_MANAGE);

    const lookups = useCommercialLookups({
        warehouses: canAccess,
        suppliers: canAccess && canManage,
        products: canAccess && canManage,
    });

    if (!canAccess) return <Navigate to="/403" replace />;
    if (id === null) return <Navigate to="/404" replace />;

    return (
        <>
            <LookupFeedback loading={lookups.loading} error={lookups.error} retry={lookups.retry} />
            <PurchaseOrdersPage
                canManage={canManage}
                suppliers={lookups.suppliers}
                warehouses={lookups.warehouses}
                products={lookups.products}
                lookupsLoading={lookups.loading}
                {...(lookups.error ? { lookupsError: getCommercialErrorMessage(lookups.error) } : {})}
                {...(id !== undefined ? { initialPurchaseId: id } : {})}
                onViewPurchase={purchaseId => navigate(`/purchase-orders/${purchaseId}`)}
                onClosePurchase={() => {
                    if (id !== undefined) navigate("/purchase-orders", { replace: true });
                }}
            />
        </>
    );
}

export function PurchaseReceiptsRoute() {
    const { can } = useAuth();
    const navigate = useNavigate();
    const id = useDocumentId();

    const canAccess = can(PERMISSIONS.PURCHASE_RECEIPT_VIEW)
        && can(PERMISSIONS.PURCHASE_RECEIPT_CREATE);

    const lookups = useCommercialLookups({ warehouses: canAccess });

    if (!canAccess) return <Navigate to="/403" replace />;
    if (id === null) return <Navigate to="/404" replace />;

    return (
        <>
            <LookupFeedback loading={lookups.loading} error={lookups.error} retry={lookups.retry} />
            <PurchaseReceiptsPage
                canAccess={canAccess}
                warehouses={lookups.warehouses}
                {...(id !== undefined ? { initialPurchaseId: id } : {})}
                onSelectPurchase={purchaseId => navigate(`/purchase-receipts/${purchaseId}`)}
            />
        </>
    );
}

export function SalesOrdersRoute() {
    const { user, can } = useAuth();
    const navigate = useNavigate();
    const id = useDocumentId();

    const canAccess = can(PERMISSIONS.SALES_ORDER_VIEW)
        && can(PERMISSIONS.SALES_ORDER_CREATE);

    const lookups = useCommercialLookups({
        customers: canAccess,
        products: canAccess,
        warehouses: canAccess,
        stocks: canAccess,
    });

    if (!user || !canAccess) return <Navigate to="/403" replace />;
    if (id === null) return <Navigate to="/404" replace />;

    return (
        <>
            <LookupFeedback loading={lookups.loading} error={lookups.error} retry={lookups.retry} />
            <SalesOrdersPage
                canAccess={canAccess}
                canManage={can(PERMISSIONS.SALES_ORDER_MANAGE)}
                currentUserId={user.id}
                customers={lookups.customers}
                warehouses={lookups.warehouses}
                products={lookups.products}
                stocksByWarehouse={lookups.stocksByWarehouse}
                lookupsLoading={lookups.loading}
                {...(lookups.error ? { lookupsError: getCommercialErrorMessage(lookups.error) } : {})}
                {...(id !== undefined ? { initialSaleId: id } : {})}
                onViewSale={saleId => navigate(`/sales-orders/${saleId}`)}
                onCloseSale={() => {
                    if (id !== undefined) navigate("/sales-orders", { replace: true });
                }}
                onInvoice={invoiceId => navigate(`/invoices/${invoiceId}`)}
            />
        </>
    );
}

export function InvoicesRoute() {
    const { can } = useAuth();
    const navigate = useNavigate();
    const id = useDocumentId();
    const canAccess = can(PERMISSIONS.INVOICE_VIEW);

    const lookups = useCommercialLookups({
        customers: canAccess,
        warehouses: canAccess,
    });

    if (!canAccess) return <Navigate to="/403" replace />;
    if (id === null) return <Navigate to="/404" replace />;

    return (
        <>
            <LookupFeedback loading={lookups.loading} error={lookups.error} retry={lookups.retry} />
            <InvoicesPage
                canAccess={canAccess}
                customers={lookups.customers}
                warehouses={lookups.warehouses}
                {...(id !== undefined ? { initialInvoiceId: id } : {})}
                onViewInvoice={invoiceId => navigate(`/invoices/${invoiceId}`)}
                onCloseInvoice={() => {
                    if (id !== undefined) navigate("/invoices", { replace: true });
                }}
                onPayment={invoiceId => navigate(`/payments/invoices/${invoiceId}`)}
                onSale={saleId => navigate(`/sales-orders/${saleId}`)}
            />
        </>
    );
}

function paymentPath(target: PaymentTarget, id?: number): string {
    const root = target === "PURCHASE"
        ? "/payments/purchases"
        : "/payments/invoices";
    return id === undefined ? root : `${root}/${id}`;
}

export function PaymentsRoute({ target }: { target: PaymentTarget }) {
    const { user, can } = useAuth();
    const navigate = useNavigate();
    const id = useDocumentId();

    const canAccess = can(PERMISSIONS.INVOICE_PAYMENT_VIEW)
        && can(PERMISSIONS.INVOICE_PAYMENT_CREATE);

    const canManage = can(PERMISSIONS.PURCHASE_PAYMENT_VIEW)
        && can(PERMISSIONS.PURCHASE_PAYMENT_CREATE);

    if (!user || !canAccess || (target === "PURCHASE" && !canManage)) {
        return <Navigate to="/403" replace />;
    }

    if (id === null) return <Navigate to="/404" replace />;

    return (
        <PaymentsPage
            canAccess={canAccess}
            canManage={canManage}
            scope={`stockflow-v6:user:${user.id}`}
            initialTarget={target}
            {...(id !== undefined ? { initialTargetId: id } : {})}
            onTargetChange={next => navigate(paymentPath(next))}
            onDocumentSelect={(next, documentId) => navigate(paymentPath(next, documentId))}
        />
    );
}

export function CompanySettingsRoute() {
    const { can } = useAuth();
    const canAccess = can(PERMISSIONS.COMPANY_SETTINGS_VIEW);

    if (!canAccess) return <Navigate to="/403" replace />;

    return (
        <CompanySettingsPage
            canAccess={canAccess}
            canEdit={can(PERMISSIONS.COMPANY_SETTINGS_UPDATE)}
        />
    );
}
