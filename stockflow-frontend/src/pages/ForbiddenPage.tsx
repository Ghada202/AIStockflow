import { ShieldAlert, LayoutDashboard } from "lucide-react";
import { Link } from "react-router-dom";

import { useAuth } from "../context/Auth";
import { getDashboardPath } from "../config/permissions";

export default function ForbiddenPage() {
    const { user } = useAuth();

    const home = user
        ? getDashboardPath(user.role)
        : "/login";

    return (
        <div className="flex min-h-screen items-center justify-center p-6">
            <div className="max-w-md text-center">

                <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-red-100">
                    <ShieldAlert
                        size={40}
                        className="text-red-600"
                    />
                </div>

                <h1 className="text-7xl font-bold text-red-600">
                    403
                </h1>

                <h2 className="mt-4 text-2xl font-semibold">
                    Accès refusé
                </h2>

                <p className="mt-3 text-slate-500">
                    Vous ne disposez pas des permissions
                    nécessaires pour accéder à cette page.
                </p>

                <Link
                    to={home}
                    className="mt-8 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-white hover:bg-blue-700"
                >
                    <LayoutDashboard size={18} />
                    Retour au tableau de bord
                </Link>

            </div>
        </div>
    );
}