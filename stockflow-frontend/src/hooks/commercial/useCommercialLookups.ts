import { useQuery } from "@tanstack/react-query";
import { useAuth } from "../../context/Auth";
import { PERMISSIONS } from "../../config/permissions";
import { api } from "../../api/client";
import { mapInBatches } from "../../lib/requestPolicy";
import { readAllPages } from "../../features/commercial-dashboard/utils/dashboardPagination";
import type { PageResponse } from "../../features/commercial-dashboard/utils/dashboardTypes";
import type { WarehouseStockSummaryResponse } from "../../types";
import type { CustomerSummaryResponse } from "../../types/commercial";

export interface CommercialOption {
    id: number;
    name: string;
}

export interface CommercialStockOption {
    productId: number;
    availableQuantity: number;
}

interface LookupRow extends CommercialOption {
    active: boolean;
}

interface LookupOptions {
    customers?: boolean;
    suppliers?: boolean;
    products?: boolean;
    warehouses?: boolean;
    stocks?: boolean;
}

const referencePolicy = {
    staleTime: 60_000,
    refetchOnMount: "always" as const,
    refetchOnWindowFocus: false,
};

async function getActiveOptions(path: string, signal: AbortSignal): Promise<CommercialOption[]> {
    const { data } = await api.get<LookupRow[]>(path, { signal });
    return data.filter(row => row.active).map(({ id, name }) => ({ id, name }));
}

async function getCustomerOptions(signal: AbortSignal): Promise<CommercialOption[]> {
    const customers = await readAllPages<CustomerSummaryResponse>(
        async (page, size) => {
            const { data } = await api.get<PageResponse<CustomerSummaryResponse>>(
                "/customers/summaries", { params: { page, size }, signal }
            );
            return data;
        },
        customer => customer.id,
        signal
    );
    return customers.filter(customer => customer.active).map(({ id, name }) => ({ id, name }));
}

async function getStockMap(
    ids: readonly number[], signal: AbortSignal
): Promise<Record<number, CommercialStockOption[]>> {
    const entries = await mapInBatches(ids, 5, signal, async (id, requestSignal) => {
        const { data } = await api.get<WarehouseStockSummaryResponse[]>(
            `/warehouse-stocks/warehouse/${id}/summary`,
            { signal: requestSignal }
        );
        return [id, data.map(stock => ({
            productId: stock.productId,
            availableQuantity: stock.quantity,
        }))] as const;
    });

    return Object.fromEntries(entries);
}

/** Role-scoped reference data; stock availability is always fetched afresh. */
export function useCommercialLookups(options: LookupOptions) {
    const { user, isAuthenticated, can } = useAuth();
    const scope = [user?.id ?? 0, user?.role ?? "guest"] as const;
    const enabled = isAuthenticated && user !== null;

    const customersEnabled = enabled && options.customers === true && can(PERMISSIONS.CUSTOMER_SUMMARY_VIEW);
    const suppliersEnabled = enabled && options.suppliers === true && can(PERMISSIONS.SUPPLIER_MANAGE);
    const productsEnabled = enabled && options.products === true && can(PERMISSIONS.PRODUCT_VIEW);
    const stocksRequested = enabled && options.stocks === true && can(PERMISSIONS.STOCK_VIEW);
    const warehousesEnabled = enabled && (options.warehouses === true || stocksRequested) && can(PERMISSIONS.WAREHOUSE_VIEW);

    const customersQuery = useQuery({
        queryKey: ["commercial", "customers", "lookup", ...scope],
        queryFn: ({ signal }) => getCustomerOptions(signal),
        enabled: customersEnabled,
        ...referencePolicy,
    });

    const suppliersQuery = useQuery({
        queryKey: ["suppliers", "commercial-lookup", ...scope],
        queryFn: ({ signal }) => getActiveOptions("/suppliers", signal),
        enabled: suppliersEnabled,
        ...referencePolicy,
    });

    const productsQuery = useQuery({
        queryKey: ["products", "commercial-lookup", ...scope],
        queryFn: ({ signal }) => getActiveOptions(
            can(PERMISSIONS.PRODUCT_MANAGE) ? "/products" : "/products/summary",
            signal
        ),
        enabled: productsEnabled,
        ...referencePolicy,
    });

    const warehousesQuery = useQuery({
        queryKey: ["warehouses", "commercial-lookup", ...scope],
        queryFn: ({ signal }) => getActiveOptions("/warehouses/active/summary", signal),
        enabled: warehousesEnabled,
        ...referencePolicy,
    });

    const warehouses = warehousesEnabled ? warehousesQuery.data ?? [] : [];
    const warehouseIds = stocksRequested
        ? warehouses.map(warehouse => warehouse.id).sort((a, b) => a - b)
        : [];
    const stocksEnabled = stocksRequested && warehousesEnabled && warehousesQuery.isSuccess && warehouseIds.length > 0;

    const stocksQuery = useQuery({
        queryKey: ["warehouse-stocks", "commercial-availability", ...scope, warehouseIds],
        queryFn: ({ signal }) => getStockMap(warehouseIds, signal),
        enabled: stocksEnabled,
        staleTime: 0,
        refetchOnMount: "always",
        refetchOnWindowFocus: true,
    });

    const requiredQueries = [
        ...(customersEnabled ? [customersQuery] : []),
        ...(suppliersEnabled ? [suppliersQuery] : []),
        ...(productsEnabled ? [productsQuery] : []),
        ...(warehousesEnabled ? [warehousesQuery] : []),
        ...(stocksEnabled ? [stocksQuery] : []),
    ];

    return {
        customers: customersEnabled ? customersQuery.data ?? [] : [],
        suppliers: suppliersEnabled ? suppliersQuery.data ?? [] : [],
        products: productsEnabled ? productsQuery.data ?? [] : [],
        warehouses,
        stocksByWarehouse: stocksEnabled ? stocksQuery.data ?? {} : {},
        loading: requiredQueries.some(query => query.isPending) || (stocksEnabled && stocksQuery.isFetching),
        error: requiredQueries.find(query => query.isError)?.error,
        retry: () => {
            requiredQueries.forEach(query => {
                if (query.isError) void query.refetch();
            });
        },
    };
}
