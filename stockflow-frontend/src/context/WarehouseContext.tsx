import {
    createContext,
    useContext,
    useState,
    useMemo,
    useCallback,
    type ReactNode,
} from "react";

import { useAuth } from "./Auth";

import {
    useWarehouseSummaries,
} from "../features/warehouses/hooks/useWarehouses";

import {
    warehouseStorage,
    type WarehouseSelection,
} from "../lib/warehouseStorage";

import type {
    WarehouseSummaryResponse,
} from "../types/warehouse.types";

// ==========================================
// CONTEXT TYPE
// ==========================================

interface WarehouseContextType {
    warehouses: WarehouseSummaryResponse[];

    selectedWarehouse: WarehouseSummaryResponse | null;

    selectedWarehouseId: number | null;

    defaultWarehouse: WarehouseSummaryResponse | null;

    selection: WarehouseSelection | null;

    isGlobalView: boolean;

    hasWarehouses: boolean;

    loading: boolean;

    isFetching: boolean;

    isError: boolean;

    error: Error | null;

    selectWarehouse: (warehouseId: number) => void;

    selectAllWarehouses: () => void;

    resetSelection: () => void;

    refreshWarehouses: () => Promise<void>;
}

// ==========================================
// CONTEXT
// ==========================================

const WarehouseContext = createContext<
    WarehouseContextType | undefined
>(undefined);

const EMPTY_WAREHOUSES: WarehouseSummaryResponse[] = [];

// ==========================================
// PROVIDER
// ==========================================

export function WarehouseProvider({
                                      children,
                                  }: {
    children: ReactNode;
}) {
    const { user, isAuthenticated } = useAuth();

    return (
        <WarehouseSessionProvider
            key={isAuthenticated && user
                ? user.id
                : "guest"}
            userId={
                isAuthenticated && user
                    ? user.id
                    : undefined
            }
        >
            {children}
        </WarehouseSessionProvider>
    );
}

// ==========================================
// SESSION PROVIDER
// ==========================================

function WarehouseSessionProvider({
                                      children,
                                      userId,
                                  }: {
    children: ReactNode;
    userId?: number;
}) {
    const enabled = userId !== undefined;

    const query = useWarehouseSummaries(
        enabled,
        userId
    );

    const [preference, setPreference] =
        useState<WarehouseSelection | null>(() => {
            return userId !== undefined
                ? warehouseStorage.get(userId)
                : null;
        });

    // ==========================================
    // ACTIVE WAREHOUSES
    // ==========================================

    const warehouses = useMemo(() => {
        if (!enabled) {
            return EMPTY_WAREHOUSES;
        }

        return (
            query.data ?? EMPTY_WAREHOUSES
        ).filter(warehouse => warehouse.active);
    }, [query.data, enabled]);

    // ==========================================
    // DEFAULT WAREHOUSE
    // ==========================================

    const defaultWarehouse = useMemo(() => {
        return warehouses.find(
            warehouse => warehouse.defaultWarehouse
        ) ?? null;
    }, [warehouses]);

    // ==========================================
    // RESOLVE CURRENT SELECTION
    // ==========================================

    const selection = useMemo<
        WarehouseSelection | null
    >(() => {
        if (!enabled || warehouses.length === 0) {
            return null;
        }

        if (preference === "all") {
            return "all";
        }

        if (
            typeof preference === "number" &&
            warehouses.some(
                warehouse => warehouse.id === preference
            )
        ) {
            return preference;
        }

        return (
            defaultWarehouse?.id ??
            warehouses[0]?.id ??
            null
        );
    }, [
        enabled,
        warehouses,
        preference,
        defaultWarehouse,
    ]);

    // ==========================================
    // SELECTED WAREHOUSE
    // ==========================================

    const selectedWarehouse = useMemo(() => {
        if (typeof selection !== "number") {
            return null;
        }

        return warehouses.find(
            warehouse => warehouse.id === selection
        ) ?? null;
    }, [warehouses, selection]);

    const selectedWarehouseId =
        selectedWarehouse?.id ?? null;

    const isGlobalView = selection === "all";

    // ==========================================
    // SELECT WAREHOUSE
    // ==========================================

    const selectWarehouse = useCallback(
        (warehouseId: number) => {
            if (userId === undefined) {
                return;
            }

            const exists = warehouses.some(
                warehouse => warehouse.id === warehouseId
            );

            if (!exists) {
                return;
            }

            setPreference(warehouseId);

            warehouseStorage.set(
                userId,
                warehouseId
            );
        },
        [userId, warehouses]
    );

    // ==========================================
    // GLOBAL VIEW
    // ==========================================

    const selectAllWarehouses = useCallback(() => {
        if (userId === undefined) {
            return;
        }

        setPreference("all");

        warehouseStorage.set(userId, "all");
    }, [userId]);

    // ==========================================
    // RESET SELECTION
    // ==========================================

    const resetSelection = useCallback(() => {
        setPreference(null);

        if (userId !== undefined) {
            warehouseStorage.remove(userId);
        }
    }, [userId]);

    // ==========================================
    // REFRESH WAREHOUSES
    // ==========================================

    const refreshWarehouses = useCallback(
        async () => {
            if (userId === undefined) {
                return;
            }

            await query.refetch();
        },
        [userId, query.refetch]
    );

    // ==========================================
    // CONTEXT VALUE
    // ==========================================

    const value = useMemo<WarehouseContextType>(
        () => ({
            warehouses,

            selectedWarehouse,

            selectedWarehouseId,

            defaultWarehouse,

            selection,

            isGlobalView,

            hasWarehouses: warehouses.length > 0,

            loading: enabled && query.isPending,

            isFetching: enabled && query.isFetching,

            isError: enabled && query.isError,

            error: enabled ? query.error : null,

            selectWarehouse,

            selectAllWarehouses,

            resetSelection,

            refreshWarehouses,
        }),
        [
            warehouses,
            selectedWarehouse,
            selectedWarehouseId,
            defaultWarehouse,
            selection,
            isGlobalView,
            enabled,
            query.isPending,
            query.isFetching,
            query.isError,
            query.error,
            selectWarehouse,
            selectAllWarehouses,
            resetSelection,
            refreshWarehouses,
        ]
    );

    return (
        <WarehouseContext.Provider value={value}>
            {children}
        </WarehouseContext.Provider>
    );
}

// ==========================================
// CUSTOM HOOK
// ==========================================

export function useWarehouse(): WarehouseContextType {
    const context = useContext(WarehouseContext);

    if (!context) {
        throw new Error(
            "useWarehouse must be used inside WarehouseProvider"
        );
    }

    return context;
}