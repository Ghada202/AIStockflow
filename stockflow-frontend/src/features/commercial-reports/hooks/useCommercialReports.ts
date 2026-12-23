import { useQuery } from "@tanstack/react-query";
import { useAuth } from "../../../context/Auth";
import { PERMISSIONS, ROLES } from "../../../config/permissions";
import { fetchCommercialReport } from "../api/commercialReports.api";
import type { ReportFilters, ReportKind } from "../utils/reportTypes";

export function useCommercialReports(filters: ReportFilters | null) {
    const { user, isAuthenticated, can } = useAuth();
    const canAccess = isAuthenticated && user !== null && can(PERMISSIONS.COMMERCIAL_REPORT_VIEW);
    const canFinance = canAccess && (user?.role === ROLES.ADMIN || user?.role === ROLES.MANAGER) &&
        can(PERMISSIONS.FINANCIAL_VIEW) && can(PERMISSIONS.PURCHASE_ORDER_MANAGE) &&
        can(PERMISSIONS.SALES_ORDER_MANAGE);
    const canSupplierPayments = canFinance && can(PERMISSIONS.PURCHASE_PAYMENT_VIEW);
    const canExport = canAccess && can(PERMISSIONS.COMMERCIAL_REPORT_EXPORT);
    const allowedKinds: ReportKind[] = [];
    if (canAccess) {
        if (can(PERMISSIONS.PURCHASE_ORDER_VIEW)) allowedKinds.push("PURCHASES");
        if (can(PERMISSIONS.SALES_ORDER_VIEW)) allowedKinds.push("SALES");
        if (can(PERMISSIONS.INVOICE_VIEW)) allowedKinds.push("INVOICES");
        if (can(PERMISSIONS.INVOICE_VIEW) && can(PERMISSIONS.INVOICE_PAYMENT_VIEW)) allowedKinds.push("CUSTOMER_PAYMENTS");
        if (canSupplierPayments && can(PERMISSIONS.PURCHASE_ORDER_VIEW)) allowedKinds.push("SUPPLIER_PAYMENTS");
        if (canFinance && can(PERMISSIONS.INVOICE_VIEW)) allowedKinds.push("FINANCIAL");
    }
    const enabled = filters !== null && allowedKinds.includes(filters.kind);
    const query = useQuery({
        queryKey: ["commercial", "reports", user?.id ?? 0, user?.role ?? "guest",
            canFinance, canSupplierPayments, filters],
        queryFn: ({ signal }) => {
            if (!filters || !enabled) throw new Error("Report access denied.");
            return fetchCommercialReport(filters, { canFinance, canSupplierPayments }, signal);
        },
        enabled,
        staleTime: 0,
        gcTime: 0,
        refetchOnWindowFocus: false,
        refetchOnReconnect: false,
        retry: false,
    });
    return { query, canAccess, canFinance, canExport, allowedKinds, enabled };
}
