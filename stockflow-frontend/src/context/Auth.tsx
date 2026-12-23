import {
    createContext,
    Fragment,
    useCallback,
    useContext,
    useEffect,
    useRef,
    useState,
    type ReactNode,
} from "react";

import { authApi } from "../features/auth/api/auth.api";
import { tokenStorage } from "../lib/storage";
import { getErrorStatus } from "../lib/errors";
import { queryClient } from "../app/queryClient";
import { hasPermission, type Permission } from "../config/permissions";
import {
    isCurrentSession,
    isValidSessionUser,
    sameIdentity,
    shouldRecheckSession,
} from "../lib/sessionPolicy";
import type { User } from "../types";

interface AuthContextType {
    user: User | null;
    loading: boolean;
    isAuthenticated: boolean;
    isAdmin: boolean;
    isManager: boolean;
    isEmployee: boolean;
    login: (email: string, password: string) => Promise<void>;
    logout: () => void;
    refresh: () => Promise<void>;
    can: (permission: Permission) => boolean;
}

interface PendingRefresh {
    token: string;
    version: number;
    promise: Promise<void>;
}

const Context = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);
    const sessionVersion = useRef(0);
    const currentUserRef = useRef<User | null>(null);
    const pendingRefresh = useRef<PendingRefresh | null>(null);
    const lastVerifiedAt = useRef(0);

    const logout = useCallback(() => {
        sessionVersion.current += 1;
        tokenStorage.remove();
        currentUserRef.current = null;
        pendingRefresh.current = null;
        lastVerifiedAt.current = 0;
        setUser(null);
        setLoading(false);
        void queryClient.cancelQueries();
        queryClient.clear();
    }, []);

    const refresh = useCallback(async () => {
        const token = tokenStorage.get();
        const version = sessionVersion.current;

        if (!token) {
            if (currentUserRef.current) logout();
            return;
        }

        const previous = pendingRefresh.current;
        if (previous && previous.token === token && previous.version === version) {
            return previous.promise;
        }

        const stillCurrent = () => isCurrentSession(
            version, sessionVersion.current, token, tokenStorage.get()
        );

        const promise = (async () => {
            let currentUser: User;
            try {
                currentUser = await authApi.me();
            } catch (error) {
                if (!stillCurrent()) return;
                const status = getErrorStatus(error);
                if (status === 401 || status === 403) logout();
                throw error;
            }

            if (!stillCurrent()) return;

            if (!isValidSessionUser(currentUser)) {
                logout();
                throw new Error("Compte inactif ou session invalide.");
            }

            if (currentUserRef.current && !sameIdentity(currentUserRef.current, currentUser)) {
                // Require a new token when identity or role changes.
                // Never reuse data cached under the previous authorization.
                logout();
                throw new Error("Vos droits ont changé. Veuillez vous reconnecter.");
            }

            currentUserRef.current = currentUser;
            lastVerifiedAt.current = Date.now();
            setUser(currentUser);
        })();

        const entry = { token, version, promise };
        pendingRefresh.current = entry;
        try {
            await promise;
        } finally {
            if (pendingRefresh.current === entry) pendingRefresh.current = null;
        }
    }, [logout]);

    const login = useCallback(async (email: string, password: string) => {
        logout();
        const version = sessionVersion.current;
        setLoading(true);

        try {
            const response = await authApi.login({ email: email.trim(), password });
            if (version !== sessionVersion.current) {
                throw new Error("Connexion annulée.");
            }
            if (typeof response.accessToken !== "string" || !response.accessToken.trim()) {
                throw new Error("Réponse de connexion invalide.");
            }

            tokenStorage.set(response.accessToken);
            await refresh();
            if (version !== sessionVersion.current || !currentUserRef.current) {
                throw new Error("Session interrompue.");
            }
        } catch (error) {
            if (version === sessionVersion.current) logout();
            throw error;
        } finally {
            if (version === sessionVersion.current) setLoading(false);
        }
    }, [logout, refresh]);

    useEffect(() => {
        let mounted = true;
        const version = sessionVersion.current;

        const initialize = async () => {
            try {
                if (tokenStorage.hasToken()) await refresh();
            } catch {
                // No previously verified identity after a fresh page load.
                // Fail closed rather than trusting an unverified token.
                if (mounted && sessionVersion.current === version) logout();
            } finally {
                if (mounted && sessionVersion.current === version) setLoading(false);
            }
        };

        const recheck = () => {
            if (!currentUserRef.current) return;
            if (!tokenStorage.hasToken()) {
                logout();
                return;
            }

            if (shouldRecheckSession(lastVerifiedAt.current, Date.now(), document.visibilityState !== "hidden")) {
                // Transient network errors do not destroy an already verified
                // session. 401/403 are handled inside refresh.
                void refresh().catch(() => undefined);
            }
        };

        window.addEventListener("stockflow:unauthorized", logout);
        window.addEventListener("stockflow:logout", logout);
        window.addEventListener("focus", recheck);
        window.addEventListener("online", recheck);
        document.addEventListener("visibilitychange", recheck);
        void initialize();

        return () => {
            mounted = false;
            sessionVersion.current += 1;
            pendingRefresh.current = null;
            window.removeEventListener("stockflow:unauthorized", logout);
            window.removeEventListener("stockflow:logout", logout);
            window.removeEventListener("focus", recheck);
            window.removeEventListener("online", recheck);
            document.removeEventListener("visibilitychange", recheck);
        };
    }, [logout, refresh]);

    const can = useCallback((permission: Permission) => {
        return user?.active === true && hasPermission(user.role, permission);
    }, [user]);

    return (
        <Context.Provider value={{
            user,
            loading,
            isAuthenticated: user?.active === true,
            isAdmin: user?.role === "ROLE_ADMIN",
            isManager: user?.role === "ROLE_MANAGER",
            isEmployee: user?.role === "ROLE_EMPLOYEE",
            login,
            logout,
            refresh,
            can,
        }}>
            <Fragment key={`${user?.id ?? "guest"}:${user?.role ?? "none"}`}>
                {children}
            </Fragment>
        </Context.Provider>
    );
}

export function useAuth(): AuthContextType {
    const context = useContext(Context);
    if (!context) throw new Error("useAuth must be used inside AuthProvider");
    return context;
}
