import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { cloneElement } from "react";
import type { ReactElement } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { makeCommercialFixtures, paginated } from "../fixtures/commercialFixtures";

const mocked = vi.hoisted(() => ({
    get: vi.fn(),
    export: vi.fn(),
    role: "ROLE_EMPLOYEE" as "ROLE_EMPLOYEE" | "ROLE_MANAGER" | "ROLE_ADMIN",
}));

vi.mock("../../src/api/client", () => ({ api: { get: mocked.get } }));
vi.mock("../../src/context/Auth", async () => {
    const { hasPermission } = await import("../../src/config/permissions");
    type Permission = import("../../src/config/permissions").Permission;
    return {
        useAuth: () => ({
            user: { id: mocked.role === "ROLE_EMPLOYEE" ? 2 : 1, role: mocked.role, active: true },
            isAuthenticated: true,
            can: (permission: Permission) => hasPermission(mocked.role, permission),
        }),
    };
});
vi.mock("../../src/hooks/commercial", () => ({
    getCommercialErrorMessage: (error: unknown) => error instanceof Error ? error.message : "Commercial error",
}));
vi.mock("../../src/features/commercial-reports/utils/reportExport", () => ({
    downloadReport: mocked.export,
}));

import CommercialDashboardPage from "../../src/features/commercial-dashboard/pages/CommercialDashboardPage";
import CommercialReportsPage from "../../src/features/commercial-reports/pages/CommercialReportsPage";

const clients: QueryClient[] = [];

function mount(page: ReactElement) {
    const client = new QueryClient({
        defaultOptions: { queries: { retry: false, gcTime: 0 }, mutations: { retry: false } },
    });
    clients.push(client);
    const tree = () => (
        <QueryClientProvider client={client}><MemoryRouter>{cloneElement(page)}</MemoryRouter></QueryClientProvider>
    );
    const result = render(tree());
    return { ...result, client, rerenderAuth: () => result.rerender(tree()) };
}

beforeEach(() => {
    mocked.role = "ROLE_EMPLOYEE";
    mocked.get.mockReset();
    mocked.export.mockReset();

    // Use current date, because Step 6.12 & 6.13 derive their default range from now.
    const fixture = makeCommercialFixtures(new Date());
    mocked.get.mockImplementation((path: string, config?: { params?: { page?: number; size?: number } }) => {
        const page = config?.params?.page ?? 0;
        const size = config?.params?.size ?? 100;
        if (path === "/purchase-orders/summaries" || path === "/purchase-orders") {
            return Promise.resolve({ data: paginated([fixture.purchase], page, size) });
        }
        if (path === "/sales-orders") return Promise.resolve({ data: paginated([fixture.sale], page, size) });
        if (path === "/sales-orders/management") return Promise.resolve({
            data: paginated([{ sale: fixture.sale, grossProfit: 40 }], page, size),
        });
        if (path === "/invoices") return Promise.resolve({ data: paginated([fixture.invoice], page, size) });
        if (path === "/purchase-orders/11/payments") return Promise.resolve({ data: [fixture.purchasePayment] });
        if (path === "/invoices/33/payments") return Promise.resolve({ data: [fixture.invoicePayment] });
        return Promise.reject(new Error(`Unexpected API path: ${path}`));
    });
});

afterEach(() => {
    for (const client of clients.splice(0)) client.clear();
});

describe("Commercial dashboard with real React Query hook and mocked Axios", () => {
    it("shows operational KPIs for Employee without calling detailed endpoints", async () => {
        mount(<CommercialDashboardPage />);
        expect(await screen.findByRole("heading", { name: "Operations" })).toBeInTheDocument();
        expect(screen.getByRole("heading", { name: "Purchase orders" })).toBeInTheDocument();
        expect(screen.queryByRole("heading", { name: "Financial overview" })).not.toBeInTheDocument();
        expect(mocked.get.mock.calls.map(call => call[0])).toEqual([
            "/purchase-orders/summaries", "/sales-orders", "/invoices",
        ]);
    });

    it("shows finance and calculated supplier balances for Manager", async () => {
        mocked.role = "ROLE_MANAGER";
        mount(<CommercialDashboardPage />);
        expect(await screen.findByRole("heading", { name: "Financial overview" })).toBeInTheDocument();
        const heading = await screen.findByRole("heading", { name: "Outstanding supplier balance" });
        const card = heading.closest("article");
        expect(card).not.toBeNull();
        expect(within(card as HTMLElement).getByText("88.875 TND")).toBeInTheDocument();
    });

    it("removes financial content when the current identity changes to Employee", async () => {
        mocked.role = "ROLE_ADMIN";
        const view = mount(<CommercialDashboardPage />);
        expect(await screen.findByRole("heading", { name: "Financial overview" })).toBeInTheDocument();
        mocked.role = "ROLE_EMPLOYEE";
        view.rerenderAuth();
        expect(screen.queryByRole("heading", { name: "Financial overview" })).not.toBeInTheDocument();
        expect(await screen.findByRole("heading", { name: "Operations" })).toBeInTheDocument();
        expect(screen.queryByRole("heading", { name: "Supplier balances" })).not.toBeInTheDocument();
    });

    it("reports an API error instead of displaying zero KPIs", async () => {
        mocked.get.mockRejectedValue(new Error("Service unavailable"));
        mount(<CommercialDashboardPage />);
        expect(await screen.findByText("Unable to load the dashboard")).toBeInTheDocument();
        expect(screen.queryByRole("heading", { name: "Operations" })).not.toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
    });
});

describe("Commercial reports with real React Query hook and mocked Axios", () => {
    it("does not fetch before Generate and restricts employee report choices", async () => {
        mount(<CommercialReportsPage />);
        expect(screen.getByText("Select filters and generate a report.")).toBeInTheDocument();
        expect(mocked.get).not.toHaveBeenCalled();
        const reportSelect = screen.getByLabelText("Report");
        expect(within(reportSelect).getByRole("option", { name: "Purchase orders" })).toBeInTheDocument();
        expect(within(reportSelect).queryByRole("option", { name: "Supplier payments" })).not.toBeInTheDocument();
        expect(within(reportSelect).queryByRole("option", { name: "Financial overview" })).not.toBeInTheDocument();

        fireEvent.click(screen.getByRole("button", { name: "Generate report" }));
        expect(await screen.findByText("PO-QA-11")).toBeInTheDocument();
        expect(screen.queryByRole("columnheader", { name: "Total TTC (TND)" })).not.toBeInTheDocument();
        expect(mocked.get.mock.calls.map(call => call[0])).toEqual(["/purchase-orders/summaries"]);
    });

    it("shows manager financial columns and passes all authorized rows to Excel export", async () => {
        mocked.role = "ROLE_MANAGER";
        const fixture = makeCommercialFixtures(new Date());
        const docs = Array.from({ length: 101 }, (_, i) => ({
            ...fixture.purchase, id: i + 1, reference: `PO-QA-${i + 1}`,
        }));
        mocked.get.mockImplementation((path: string, config?: { params?: { page?: number; size?: number } }) => {
            expect(path).toBe("/purchase-orders");
            return Promise.resolve({ data: paginated(docs, config?.params?.page, config?.params?.size) });
        });
        mount(<CommercialReportsPage />);
        fireEvent.click(screen.getByRole("button", { name: "Generate report" }));
        expect(await screen.findByRole("columnheader", { name: "Total TTC (TND)" })).toBeInTheDocument();
        expect(screen.queryByText("PO-QA-101")).not.toBeInTheDocument(); // only page 1 is rendered
        const excel = screen.getByRole("button", { name: "Export Excel" });
        await waitFor(() => expect(excel).toBeEnabled());
        fireEvent.click(excel);
        expect(mocked.export).toHaveBeenCalledWith(
            expect.objectContaining({ rows: expect.arrayContaining([expect.objectContaining({ id: "101" })]) }),
            expect.objectContaining({ kind: "PURCHASES" }), "xlsx",
        );
        expect(mocked.export.mock.calls[0]?.[0].rows).toHaveLength(101);
    });

    it("hides old results and disables export when filters change", async () => {
        mount(<CommercialReportsPage />);
        fireEvent.click(screen.getByRole("button", { name: "Generate report" }));
        expect(await screen.findByText("PO-QA-11")).toBeInTheDocument();
        fireEvent.change(screen.getByLabelText("Document search"), { target: { value: "NEW FILTER" } });
        expect(screen.queryByText("PO-QA-11")).not.toBeInTheDocument();
        expect(screen.queryByRole("button", { name: "Export Excel" })).not.toBeInTheDocument();
        expect(mocked.export).not.toHaveBeenCalled();
    });

    it("does not offer an export after a failed report", async () => {
        mocked.get.mockRejectedValue(new Error("Second page failed"));
        mount(<CommercialReportsPage />);
        fireEvent.click(screen.getByRole("button", { name: "Generate report" }));
        expect(await screen.findByText("Unable to generate report")).toBeInTheDocument();
        expect(screen.queryByRole("button", { name: "Export Excel" })).not.toBeInTheDocument();
    });
});
