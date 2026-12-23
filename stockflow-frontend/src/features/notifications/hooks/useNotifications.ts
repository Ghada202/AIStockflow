import {
    useQuery,
    useMutation,
    useQueryClient,
} from "@tanstack/react-query";

import { toast } from "sonner";

import { notificationsApi } from "../api/notifications.api";
import { queryKeys } from "../../../lib/queryKeys";
import { getErrorMessage } from "../../../lib/errors";

import type {
    Role,
    NotificationFilters,
} from "../../../types";

const POLLING_INTERVAL = 30_000;

export function canViewNotifications(role?: Role) {
    return (
        role === "ROLE_ADMIN" ||
        role === "ROLE_MANAGER"
    );
}

export function useNotifications(
    role?: Role,
    filters: NotificationFilters = {}
) {
    return useQuery({
        queryKey: [
            ...queryKeys.notifications.all,
            "list",
            role,
            filters,
        ],

        queryFn: () =>
            notificationsApi.search(filters),

        enabled: canViewNotifications(role),

        staleTime: 15_000,

        refetchInterval: POLLING_INTERVAL,

        refetchIntervalInBackground: false,
    });
}

export function useNotificationStats(role?: Role) {
    return useQuery({
        queryKey: [
            ...queryKeys.notifications.all,
            "stats",
            role,
        ],

        queryFn: notificationsApi.getStats,

        enabled: canViewNotifications(role),

        refetchInterval: POLLING_INTERVAL,

        refetchIntervalInBackground: false,
    });
}

export function useUnresolvedNotificationCount(
    role?: Role
) {
    return useQuery({
        queryKey: [
            ...queryKeys.notifications.all,
            "unresolved-count",
            role,
        ],

        queryFn: notificationsApi.getUnresolvedCount,

        enabled: canViewNotifications(role),

        refetchInterval: POLLING_INTERVAL,

        refetchIntervalInBackground: false,
    });
}

export function useRecentNotifications(
    role?: Role,
    enabled = true
) {
    return useQuery({
        queryKey: [
            ...queryKeys.notifications.all,
            "recent",
            role,
        ],

        queryFn: () =>
            notificationsApi.getUnresolvedPage({
                page: 0,
                size: 5,
            }),

        enabled:
            enabled &&
            canViewNotifications(role),

        refetchInterval: POLLING_INTERVAL,
    });
}

export function useResolveNotification() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (id: number) =>
            notificationsApi.resolve(id),

        onSuccess: async () => {
            await Promise.all([
                queryClient.invalidateQueries({
                    queryKey: queryKeys.notifications.all,
                }),

                queryClient.invalidateQueries({
                    queryKey: queryKeys.dashboard.all,
                }),
            ]);

            toast.success(
                "Notification resolved successfully"
            );
        },

        onError: (error) => {
            toast.error(getErrorMessage(error));
        },
    });
}