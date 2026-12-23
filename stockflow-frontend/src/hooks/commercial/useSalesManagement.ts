import {
    useQuery,
    keepPreviousData,
} from "@tanstack/react-query";

import {
    salesManagementApi,
} from "../../api/commercial";

import type {
    SalesOrderSearchParams,
} from "../../api/commercial";

import { commercialKeys } from "./commercial.keys";

// ==========================================
// MANAGEMENT LIST
// ==========================================

export function useSalesManagement(
    params: SalesOrderSearchParams | undefined,
    canManage: boolean
) {
    return useQuery({
        queryKey: commercialKeys.salesManagement.list(params),

        queryFn: () =>
            salesManagementApi.search(params),

        placeholderData: canManage
            ? keepPreviousData
            : undefined,

        enabled: canManage,

        select: (data) =>
            canManage ? data : undefined,
    });
}

// ==========================================
// MANAGEMENT DETAILS
// ==========================================

export function useSalesManagementDetails(
    id: number,
    canManage: boolean
) {
    return useQuery({
        queryKey: commercialKeys.salesManagement.detail(id),

        queryFn: () =>
            salesManagementApi.getById(id),

        enabled:
            canManage &&
            Number.isSafeInteger(id) &&
            id > 0,

        select: (data) =>
            canManage ? data : undefined,
    });
}