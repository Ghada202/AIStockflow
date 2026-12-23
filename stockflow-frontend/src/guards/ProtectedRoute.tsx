import {
    Navigate,
    Outlet,
    useLocation,
} from "react-router-dom";

import type { ReactNode } from "react";
import { useAuth } from "../context/Auth";

interface ProtectedRouteProps {
    children?: ReactNode;
}

export function ProtectedRoute({
                                   children,
                               }: ProtectedRouteProps) {
    const { isAuthenticated, loading } = useAuth();
    const location = useLocation();

    if (loading) {
        return (
            <div className="flex min-h-screen items-center justify-center">
                <div className="h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-blue-600" />
            </div>
        );
    }

    if (!isAuthenticated) {
        return (
            <Navigate
                to="/login"
                replace
                state={{ from: location }}
            />
        );
    }

    return children ?? <Outlet />;
}

export default ProtectedRoute;