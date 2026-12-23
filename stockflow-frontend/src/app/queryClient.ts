import { QueryClient } from "@tanstack/react-query";
import { getErrorStatus } from "../lib/errors";
import { canRetryQuery, queryRetryDelay } from "../lib/requestPolicy";

export const queryClient = new QueryClient({
    defaultOptions: {
        queries: {
            staleTime: 30_000,
            gcTime: 5 * 60_000,
            refetchOnWindowFocus: true,
            refetchOnReconnect: true,
            retry: (failureCount, error) => canRetryQuery(
                failureCount,
                getErrorStatus(error) ?? undefined,
                error instanceof Error ? error.name : undefined,
            ),
            retryDelay: queryRetryDelay,
        },
        mutations: {
            // Do not auto-retry or pause-and-replay business writes when
            // connectivity returns. A network failure may still mean that
            // the backend committed; check status/idempotency before retry.
            retry: false,
            networkMode: "always",
        },
    },
});
