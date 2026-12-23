import type { PageResponse } from "./dashboardTypes";

export const DASHBOARD_PAGE_SIZE = 100;
export const DASHBOARD_MAX_PAGES = 100;

/**
 * The backend does not support date filtering on these lists. Read every
 * page (up to a deliberate limit), or fail rather than display partial KPIs.
 */
export async function readAllPages<T>(
    fetchPage: (page: number, size: number) => Promise<PageResponse<T>>,
    getId: (item: T) => number,
    signal: AbortSignal,
): Promise<T[]> {
    const rows: T[] = [];
    const ids = new Set<number>();
    let expectedTotal: number | undefined;
    let expectedPages: number | undefined;

    for (let page = 0; page < DASHBOARD_MAX_PAGES; page += 1) {
        if (signal.aborted) throw new DOMException("Dashboard request cancelled.", "AbortError");

        const result = await fetchPage(page, DASHBOARD_PAGE_SIZE);
        if (signal.aborted) throw new DOMException("Dashboard request cancelled.", "AbortError");
        if (
            result.number !== page ||
            !Number.isSafeInteger(result.totalPages) || result.totalPages < 0 ||
            !Number.isSafeInteger(result.totalElements) || result.totalElements < 0 ||
            !Array.isArray(result.content) || result.content.length > DASHBOARD_PAGE_SIZE
        ) {
            throw new Error("Unexpected V6 pagination response.");
        }

        if (result.totalPages > DASHBOARD_MAX_PAGES || result.totalElements > DASHBOARD_MAX_PAGES * DASHBOARD_PAGE_SIZE) {
            throw new Error("Dashboard limit reached (10,000 records per list). A server-side KPI endpoint is required.");
        }

        if (expectedTotal === undefined) {
            expectedTotal = result.totalElements;
            expectedPages = result.totalPages;
        } else if (expectedTotal !== result.totalElements || expectedPages !== result.totalPages) {
            throw new Error("Documents changed while loading the dashboard. Please refresh.");
        }

        for (const item of result.content) {
            const id = getId(item);
            if (!Number.isSafeInteger(id) || id <= 0 || ids.has(id)) {
                throw new Error("Duplicate or invalid document identifier. Please refresh.");
            }
            ids.add(id);
            rows.push(item);
        }

        if (result.last || page + 1 >= result.totalPages) {
            if (rows.length !== expectedTotal) {
                throw new Error("Incomplete document list. Please refresh.");
            }
            return rows;
        }

        if (result.content.length === 0) throw new Error("Incomplete document list. Please refresh.");
    }

    throw new Error("Dashboard page limit reached.");
}
