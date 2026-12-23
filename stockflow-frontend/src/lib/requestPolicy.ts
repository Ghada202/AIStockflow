/** Pure helpers shared by lookups, authentication and React Query. */
export function canRetryQuery(failureCount: number, status: number | undefined, errorName?: string): boolean {
    if (errorName === "AbortError" || errorName === "CanceledError") return false;
    if (status !== undefined && status >= 400 && status < 500) return false;
    return failureCount < 2;
}

export function queryRetryDelay(attempt: number): number {
    return Math.min(1000 * 2 ** Math.max(0, attempt), 5000);
}

/** Run bounded batches with cancellation. A failed batch rejects the whole
 * result; callers never publish a silently incomplete stock map. */
export async function mapInBatches<T, R>(
    items: readonly T[],
    concurrency: number,
    signal: AbortSignal,
    load: (item: T, signal: AbortSignal) => Promise<R>,
): Promise<R[]> {
    if (!Number.isSafeInteger(concurrency) || concurrency < 1) {
        throw new Error("Concurrency must be a positive integer.");
    }

    const throwIfAborted = () => {
        if (signal.aborted) throw new DOMException("Request cancelled.", "AbortError");
    };

    throwIfAborted();
    const result: R[] = [];
    for (let offset = 0; offset < items.length; offset += concurrency) {
        throwIfAborted();
        // Wait for the entire batch to settle before failing, so a query
        // retry cannot overlap with unfinished requests from this batch.
        const batch = await Promise.allSettled(
            items.slice(offset, offset + concurrency).map(item =>
                Promise.resolve().then(() => {
                    throwIfAborted();
                    return load(item, signal);
                })
            )
        );
        throwIfAborted();
        for (const entry of batch) {
            if (entry.status === "rejected") throw entry.reason;
            result.push(entry.value);
        }
    }
    return result;
}
