import { useQuery } from "@tanstack/react-query";
import { useAuth } from "../../../context/Auth";
import { PERMISSIONS, ROLES } from "../../../config/permissions";

import {
    fetchCommercialDashboard, fetchSupplierBalances, MAX_SUPPLIER_HISTORIES,
} from "../api/commercialDashboard.api";
import { makePeriod } from "../utils/dashboardMetrics";
import type { PeriodMonths } from "../utils/dashboardTypes";

export function useCommercialDashboard(months: PeriodMonths) {
    const { user, isAuthenticated, can } = useAuth();

    const canAccess = isAuthenticated && user !== null &&
        can(PERMISSIONS.COMMERCIAL_DASHBOARD_VIEW) &&
        can(PERMISSIONS.PURCHASE_ORDER_VIEW) &&
        can(PERMISSIONS.SALES_ORDER_VIEW) &&
        can(PERMISSIONS.INVOICE_VIEW);

    const canFinance = canAccess &&
        (user?.role === ROLES.ADMIN || user?.role === ROLES.MANAGER) &&
        can(PERMISSIONS.FINANCIAL_VIEW) &&
        can(PERMISSIONS.PURCHASE_ORDER_MANAGE) &&
        can(PERMISSIONS.SALES_ORDER_MANAGE);

    const canSupplierPayments = canFinance && can(PERMISSIONS.PURCHASE_PAYMENT_VIEW);
    const period = makePeriod(months);
    const scope = [user?.id ?? 0, user?.role ?? "guest", period.startMonth, period.endMonth] as const;

    const dashboardQuery = useQuery({
        queryKey: ["commercial", "dashboard", ...scope, canFinance],
        queryFn: ({ signal }) => {
            if (!canAccess) throw new Error("Dashboard access denied.");
            return fetchCommercialDashboard(period, canFinance, signal);
        },
        enabled: canAccess,
        staleTime: 60_000,
        refetchOnWindowFocus: false,
        refetchOnMount: "always",
        retry: false,
    });

    const committedPurchases = canSupplierPayments
        ? dashboardQuery.data?.finance?.committedPurchases
        : undefined;
    const supplierLimitReached = (committedPurchases?.length ?? 0) > MAX_SUPPLIER_HISTORIES;

    const supplierQuery = useQuery({
        // A fresh main result must produce a fresh supplier calculation.
        // Never reuse supplier balances from a different user, role or period.
        queryKey: ["commercial", "dashboard", "supplier-balances", ...scope, dashboardQuery.dataUpdatedAt],
        queryFn: ({ signal }) => {
            if (!canSupplierPayments || !committedPurchases || supplierLimitReached) {
                throw new Error("Supplier balances are unavailable.");
            }
            return fetchSupplierBalances(committedPurchases, signal);
        },
        enabled: canSupplierPayments && dashboardQuery.isSuccess &&
            committedPurchases !== undefined && !supplierLimitReached,
        staleTime: 60_000,
        refetchOnWindowFocus: false,
        retry: false,
    });

    return {
        canAccess, canFinance, canSupplierPayments, period,
        dashboardQuery, supplierQuery, supplierLimitReached,
        refresh: () => {
            if (canAccess) void dashboardQuery.refetch();
        },
        refreshSupplier: () => {
            if (canSupplierPayments && committedPurchases !== undefined && !supplierLimitReached) {
                void supplierQuery.refetch();
            }
        },
    };
}
