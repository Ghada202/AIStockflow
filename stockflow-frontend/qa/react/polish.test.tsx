import { act, render, renderHook, screen, waitFor } from "@testing-library/react";
import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";

const mocks = vi.hoisted(() => ({
    token: null as string | null,
    me: vi.fn(),
    login: vi.fn(),
    clear: vi.fn(),
    cancelQueries: vi.fn(),
}));

vi.mock("../../src/features/auth/api/auth.api", () => ({
    authApi: { login: mocks.login, me: mocks.me },
}));

vi.mock("../../src/lib/storage", () => ({
    tokenStorage: {
        get: () => mocks.token,
        hasToken: () => Boolean(mocks.token),
        set: (token: string) => { mocks.token = token; },
        remove: () => { mocks.token = null; },
    },
}));

vi.mock("../../src/lib/errors", () => ({
    getErrorStatus: (error: { status?: number } | null) => error?.status,
}));

vi.mock("../../src/app/queryClient", () => ({
    queryClient: { cancelQueries: mocks.cancelQueries, clear: mocks.clear },
}));

import { AuthProvider, useAuth } from "../../src/context/Auth";
import ConnectionNotice from "../../src/components/common/ConnectionNotice";
import { PERMISSIONS } from "../../src/config/permissions";
import type { User } from "../../src/types";

const manager: User = {
    id: 10,
    fullName: "Test Manager",
    email: "manager@example.test",
    active: true,
    role: "ROLE_MANAGER",
};

const Wrapper = ({ children }: { children: ReactNode }) => <AuthProvider>{children}</AuthProvider>;

function deferred<T>() {
    let resolve!: (value: T) => void;
    const promise = new Promise<T>(done => { resolve = done; });
    return { promise, resolve };
}

beforeEach(() => {
    vi.resetAllMocks();
    mocks.token = null;
    mocks.login.mockResolvedValue({ accessToken: "test-token" });
    mocks.me.mockResolvedValue(manager);
    mocks.cancelQueries.mockResolvedValue(undefined);
});

afterEach(() => { vi.restoreAllMocks(); });

async function signedIn() {
    const hook = renderHook(() => useAuth(), { wrapper: Wrapper });
    await waitFor(() => expect(hook.result.current.loading).toBe(false));
    await act(async () => hook.result.current.login("manager@example.test", "test-password"));
    expect(hook.result.current.isManager).toBe(true);
    mocks.me.mockClear();
    mocks.clear.mockClear();
    return hook;
}

describe("V6.15 session protection", () => {
    it("coalesces simultaneous requests for the current session", async () => {
        const { result } = await signedIn();
        const pending = deferred<User>();
        mocks.me.mockReturnValueOnce(pending.promise);
        await act(async () => {
            const first = result.current.refresh();
            const second = result.current.refresh();
            expect(mocks.me).toHaveBeenCalledTimes(1);
            pending.resolve(manager);
            await Promise.all([first, second]);
        });
        expect(result.current.isAuthenticated).toBe(true);
    });

    it("ignores a refresh response after logout", async () => {
        const { result } = await signedIn();
        const pending = deferred<User>();
        mocks.me.mockReturnValueOnce(pending.promise);
        await act(async () => {
            const refresh = result.current.refresh();
            result.current.logout();
            pending.resolve(manager);
            await refresh;
        });
        expect(result.current.user).toBeNull();
        expect(mocks.token).toBeNull();
        expect(mocks.clear).toHaveBeenCalled();
        expect(result.current.can(PERMISSIONS.FINANCIAL_VIEW)).toBe(false);
    });

    it("requires new login and clears cache after a role change", async () => {
        const { result } = await signedIn();
        mocks.me.mockResolvedValueOnce({ ...manager, role: "ROLE_EMPLOYEE" });
        await act(async () => {
            await expect(result.current.refresh()).rejects.toThrow();
        });
        expect(result.current.user).toBeNull();
        expect(mocks.token).toBeNull();
        expect(mocks.clear).toHaveBeenCalled();
    });

    it("fails closed on forbidden identity verification", async () => {
        const { result } = await signedIn();
        mocks.me.mockRejectedValueOnce({ status: 403 });
        await act(async () => {
            await expect(result.current.refresh()).rejects.toEqual({ status: 403 });
        });
        expect(result.current.isAuthenticated).toBe(false);
        expect(mocks.clear).toHaveBeenCalled();
    });

    it("a temporary network error does not remove an already verified identity", async () => {
        const { result } = await signedIn();
        mocks.me.mockRejectedValueOnce(new Error("Network error"));
        await act(async () => {
            await expect(result.current.refresh()).rejects.toThrow("Network error");
        });
        expect(result.current.isAuthenticated).toBe(true);
        expect(mocks.token).toBe("test-token");
    });
});

describe("V6.15 connection feedback", () => {
    it("announces an offline transition and hides the notice on reconnect", () => {
        const status = vi.spyOn(navigator, "onLine", "get").mockReturnValue(true);
        render(<ConnectionNotice />);
        expect(screen.queryByText("Offline")).toBeNull();
        status.mockReturnValue(false);
        act(() => { window.dispatchEvent(new Event("offline")); });
        expect(screen.getByRole("status")).toHaveTextContent("Offline");
        status.mockReturnValue(true);
        act(() => { window.dispatchEvent(new Event("online")); });
        expect(screen.queryByText("Offline")).toBeNull();
    });
});
