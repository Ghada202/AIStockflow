import {
    useEffect,
} from "react";

import {
    Outlet,
    useLocation,
} from "react-router-dom";

import { useSidebar } from "../hooks/useSidebar";
import { cn } from "../lib/utils";

import Sidebar from "./Sidebar";
import Header from "./Header";
import RouteContentBoundary from "../components/common/RouteContentBoundary";
import ConnectionNotice from "../components/common/ConnectionNotice";

export default function DashboardLayout() {
    const location = useLocation();

    const {
        collapsed,
        mobileOpen,
        isMobile,
        toggleSidebar,
        closeMobileSidebar,
    } = useSidebar();

    const drawerOpen = isMobile && mobileOpen;

    useEffect(() => {
        closeMobileSidebar();
    }, [location.pathname, closeMobileSidebar]);

    useEffect(() => {
        if (!drawerOpen) return;

        const previousFocus =
            document.activeElement instanceof HTMLElement
                ? document.activeElement
                : null;

        const previousOverflow =
            document.body.style.overflow;

        document.body.style.overflow = "hidden";

        const drawer = document.getElementById("stockflow-sidebar");
        drawer?.querySelector<HTMLButtonElement>(".sf-sidebar-close")?.focus();

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") {
                event.preventDefault();
                closeMobileSidebar();
                return;
            }
            if (event.key !== "Tab" || !drawer) return;

            const focusable = Array.from(drawer.querySelectorAll<HTMLElement>(
                'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]'
            )).filter(element => element.tabIndex >= 0 && element.getClientRects().length > 0);
            const first = focusable[0];
            const last = focusable[focusable.length - 1];
            if (!first || !last) {
                event.preventDefault();
                return;
            }
            if (!drawer.contains(document.activeElement)) {
                event.preventDefault();
                (event.shiftKey ? last : first).focus();
            } else if (event.shiftKey && document.activeElement === first) {
                event.preventDefault();
                last.focus();
            } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first.focus();
            }
        };

        document.addEventListener("keydown", handleKeyDown);

        return () => {
            document.removeEventListener("keydown", handleKeyDown);
            document.body.style.overflow = previousOverflow;

            if (previousFocus?.isConnected) {
                previousFocus.focus({ preventScroll: true });
            }
        };
    }, [drawerOpen, closeMobileSidebar]);

    return (
        <div
            className={cn(
                "sf-dashboard-shell",
                collapsed &&
                !isMobile &&
                "sf-dashboard-shell--collapsed"
            )}
        >
            <a
                href="#sf-main-content"
                className="sf-skip-link"
                tabIndex={drawerOpen ? -1 : undefined}
            >
                Skip to main content
            </a>

            <Sidebar
                collapsed={collapsed}
                mobileOpen={mobileOpen}
                isMobile={isMobile}
                onClose={closeMobileSidebar}
            />

            {drawerOpen && (
                <div
                    className="sf-sidebar-backdrop"
                    aria-hidden="true"
                    onClick={closeMobileSidebar}
                />
            )}

            <div
                className="sf-dashboard-workspace"
                inert={drawerOpen}
            >
                <Header
                    collapsed={collapsed}
                    isMobile={isMobile}
                    mobileOpen={mobileOpen}
                    onMenuToggle={toggleSidebar}
                />

                <main
                    id="sf-main-content"
                    tabIndex={-1}
                    className="sf-dashboard-content"
                >
                    <ConnectionNotice />
                    <RouteContentBoundary>
                        <Outlet />
                    </RouteContentBoundary>
                </main>
            </div>
        </div>
    );
}
