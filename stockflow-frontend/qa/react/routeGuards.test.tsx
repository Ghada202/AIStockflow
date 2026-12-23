import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";

const auth = vi.hoisted(() => ({
    role: "ROLE_EMPLOYEE" as "ROLE_ADMIN" | "ROLE_MANAGER" | "ROLE_EMPLOYEE",
    authenticated: false,
    loading: false,
}));

vi.mock("../../src/context/Auth", async () => {
    const { hasPermission } = await import("../../src/config/permissions");
    type Permission = import("../../src/config/permissions").Permission;
    return {
        useAuth: () => ({
            user: auth.authenticated ? { id: 1, role: auth.role, active: true } : null,
            loading: auth.loading,
            isAuthenticated: auth.authenticated,
            can: (permission: Permission) => auth.authenticated && hasPermission(auth.role, permission),
        }),
    };
});

import ProtectedRoute from "../../src/guards/ProtectedRoute";
import RoleGuard from "../../src/guards/RoleGuard";
import GuestRoute from "../../src/guards/GuestRoute";
import { PERMISSIONS as P } from "../../src/config/permissions";
import { getNavigationItems } from "../../src/config/navigation";

function mount(path: string) {
    return render(
        <MemoryRouter initialEntries={[path]}>
            <Routes>
                <Route element={<GuestRoute />}>
                    <Route path="/login" element={<h1>Login screen</h1>} />
                </Route>
                <Route element={<ProtectedRoute />}>
                    <Route path="/commercial/dashboard" element={
                        <RoleGuard permissions={[P.COMMERCIAL_DASHBOARD_VIEW]}><h1>Operational dashboard</h1></RoleGuard>
                    } />
                    <Route path="/payments/purchases" element={
                        <RoleGuard permissions={[P.PURCHASE_PAYMENT_VIEW]}><h1>Supplier payments</h1></RoleGuard>
                    } />
                    <Route path="/settings/edit" element={
                        <RoleGuard permissions={[P.COMPANY_SETTINGS_UPDATE]}><h1>Edit settings</h1></RoleGuard>
                    } />
                </Route>
                <Route path="/403" element={<h1>Forbidden</h1>} />
                <Route path="/admin/dashboard" element={<h1>Admin dashboard</h1>} />
                <Route path="/manager/dashboard" element={<h1>Manager dashboard</h1>} />
                <Route path="/employee/dashboard" element={<h1>Employee dashboard</h1>} />
            </Routes>
        </MemoryRouter>,
    );
}

beforeEach(() => {
    auth.role = "ROLE_EMPLOYEE";
    auth.authenticated = false;
    auth.loading = false;
});

describe("Actual V5/V6 route guard components", () => {
    it("redirects a guest attempting to open protected commercial routes", async () => {
        mount("/commercial/dashboard");
        expect(await screen.findByRole("heading", { name: "Login screen" })).toBeInTheDocument();
    });

    it("renders an employee operational route", async () => {
        auth.authenticated = true;
        mount("/commercial/dashboard");
        expect(await screen.findByRole("heading", { name: "Operational dashboard" })).toBeInTheDocument();
    });

    it("blocks employee access to supplier payments", async () => {
        auth.authenticated = true;
        mount("/payments/purchases");
        expect(await screen.findByRole("heading", { name: "Forbidden" })).toBeInTheDocument();
        expect(screen.queryByRole("heading", { name: "Supplier payments" })).not.toBeInTheDocument();
    });

    it("permits manager access to supplier payments", async () => {
        auth.role = "ROLE_MANAGER";
        auth.authenticated = true;
        mount("/payments/purchases");
        expect(await screen.findByRole("heading", { name: "Supplier payments" })).toBeInTheDocument();
    });

    it("blocks manager from admin-only settings updates", async () => {
        auth.role = "ROLE_MANAGER";
        auth.authenticated = true;
        mount("/settings/edit");
        expect(await screen.findByRole("heading", { name: "Forbidden" })).toBeInTheDocument();
    });

    it("permits administrator to update company settings", async () => {
        auth.role = "ROLE_ADMIN";
        auth.authenticated = true;
        mount("/settings/edit");
        expect(await screen.findByRole("heading", { name: "Edit settings" })).toBeInTheDocument();
    });

    it("does not expose protected content while authentication is loading", () => {
        auth.loading = true;
        mount("/commercial/dashboard");
        expect(screen.queryByRole("heading", { name: "Operational dashboard" })).not.toBeInTheDocument();
        expect(screen.queryByRole("heading", { name: "Login screen" })).not.toBeInTheDocument();
    });

    it("redirects a signed-in employee away from login", async () => {
        auth.authenticated = true;
        mount("/login");
        expect(await screen.findByRole("heading", { name: "Employee dashboard" })).toBeInTheDocument();
    });
});

describe("Actual sidebar navigation permissions", () => {
    it("includes V6 dashboard and reports for Employee but excludes management pages", () => {
        const paths = getNavigationItems("ROLE_EMPLOYEE").map(item => item.path);
        expect(paths).toContain("/commercial/dashboard");
        expect(paths).toContain("/commercial/reports");
        expect(paths).not.toContain("/customers");
        expect(paths).not.toContain("/settings/company");
        expect(paths).not.toContain("/users");
    });

    it("includes customer and company settings pages for Manager", () => {
        const paths = getNavigationItems("ROLE_MANAGER").map(item => item.path);
        expect(paths).toContain("/customers");
        expect(paths).toContain("/settings/company");
        expect(paths).toContain("/commercial/reports");
        expect(paths).not.toContain("/users");
    });
});
