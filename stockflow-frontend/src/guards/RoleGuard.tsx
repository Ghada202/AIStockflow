import { Navigate, Outlet } from "react-router-dom";
import type { ReactNode } from "react";

import { useAuth } from "../context/Auth";
import type { Role } from "../types";
import type { Permission } from "../config/permissions";

interface RoleGuardProps {
    roles?: readonly Role[];
    permissions?: readonly Permission[];
    children?: ReactNode;
}

export function RoleGuard({
                              roles,
                              permissions,
                              children,
                          }: RoleGuardProps) {
    const {
        user,
        loading,
        isAuthenticated,
        can,
    } = useAuth();

    if (loading) {
        return (
            <div className="flex min-h-screen items-center justify-center">
                <div className="h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-blue-600" />
            </div>
        );
    }

    if (!isAuthenticated || !user) {
        return <Navigate to="/login" replace />;
    }

    const roleAllowed =
        !roles || roles.includes(user.role);

    const permissionsAllowed =
        !permissions || permissions.every(can);

    if (!roleAllowed || !permissionsAllowed) {
        return <Navigate to="/403" replace />;
    }

    return children ?? <Outlet />;
}

export default RoleGuard;