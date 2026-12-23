import { Navigate, Outlet } from "react-router-dom";
import type { ReactNode } from "react";

import { useAuth } from "../context/Auth";
import { getDashboardPath } from "../config/permissions";

interface GuestRouteProps {
    children?: ReactNode;
}

export function GuestRoute({
                               children,
                           }: GuestRouteProps) {
    const { user, loading, isAuthenticated } = useAuth();

    if (loading) {
        return (
            <div className="flex min-h-screen items-center justify-center">
                <div className="h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-blue-600" />
            </div>
        );
    }

    if (isAuthenticated && user) {
        return (
            <Navigate
                to={getDashboardPath(user.role)}
                replace
            />
        );
    }

    return children ?? <Outlet />;
}

export default GuestRoute;