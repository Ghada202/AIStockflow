import { useMemo, useState } from "react";
import {
    Boxes,
    LogOut,
    Search,
    X,
} from "lucide-react";

import { NavLink } from "react-router-dom";

import { useAuth } from "../context/Auth";
import { getNavigationGroups } from "../config/navigation";
import { filterNavigationGroups } from "../config/navigationSearch";
import { cn } from "../lib/utils";

interface SidebarProps {
    collapsed: boolean;
    mobileOpen: boolean;
    isMobile: boolean;
    onClose: () => void;
}

export default function Sidebar({
                                    collapsed,
                                    mobileOpen,
                                    isMobile,
                                    onClose,
                                }: SidebarProps) {
    const { user, logout } = useAuth();

    const [search, setSearch] = useState("");
    const compact = collapsed && !isMobile;
    const drawerOpen = isMobile && mobileOpen;
    const groups = useMemo(
        () => filterNavigationGroups(getNavigationGroups(user?.role), compact ? "" : search),
        [user?.role, compact, search]
    );

    return (
        <aside
            id="stockflow-sidebar"
            role={drawerOpen ? "dialog" : undefined}
            aria-modal={drawerOpen || undefined}
            aria-label="Main navigation"
            inert={isMobile && !mobileOpen}
            className={cn(
                "sf-sidebar",
                compact && "sf-sidebar--collapsed",
                mobileOpen && "sf-sidebar--mobile-open"
            )}
        >
            <div className="sf-sidebar-brand">
                <div className="sf-brand-icon">
                    <Boxes size={25} />
                </div>

                {!compact && (
                    <div className="sf-brand-text">
                        <strong>StockFlow</strong>
                        <span>Inventory & commercial</span>
                    </div>
                )}

                {isMobile && (
                    <button
                        type="button"
                        className="sf-sidebar-close"
                        onClick={onClose}
                        aria-label="Close navigation"
                    >
                        <X size={21} />
                    </button>
                )}
            </div>

            {!compact && (
                <div className="sf15-nav-search">
                    <Search size={17} aria-hidden="true" />
                    <input
                        type="search"
                        aria-label="Search navigation"
                        placeholder="Find a page"
                        value={search}
                        onChange={event => setSearch(event.target.value)}
                    />
                    {search && (
                        <button type="button" aria-label="Clear navigation search" onClick={() => setSearch("")}>
                            <X size={16} aria-hidden="true" />
                        </button>
                    )}
                </div>
            )}

            <nav className="sf-sidebar-navigation" aria-label="Pages">
                {!compact && groups.length === 0 && (
                    <p className="sf15-nav-empty" role="status">No matching pages.</p>
                )}
                {groups.map((group) => (
                    <div
                        key={group.id}
                        className="sf-nav-group"
                    >
                        {!compact && (
                            <div className="sf-nav-heading">
                                {group.label}
                            </div>
                        )}

                        {group.items.map((item) => {
                            const Icon = item.icon;

                            return (
                                <NavLink
                                    key={item.id}
                                    to={item.path}
                                    onClick={() => { setSearch(""); onClose(); }}
                                    title={
                                        compact
                                            ? item.label
                                            : undefined
                                    }
                                    aria-label={item.label}
                                    className={({ isActive }) =>
                                        cn(
                                            "sf-nav-link",
                                            isActive &&
                                            "sf-nav-link--active"
                                        )
                                    }
                                >
                                    <Icon
                                        size={20}
                                        aria-hidden="true"
                                    />

                                    {!compact && (
                                        <span>{item.label}</span>
                                    )}
                                </NavLink>
                            );
                        })}
                    </div>
                ))}
            </nav>

            <div className="sf-sidebar-footer">
                {!compact && (
                    <div className="sf-sidebar-version">
                        StockFlow V6.0
                    </div>
                )}

                <button
                    type="button"
                    className="sf-nav-link sf-logout"
                    title={compact ? "Sign out" : undefined}
                    aria-label="Sign out"
                    onClick={() => {
                        onClose();
                        logout();
                    }}
                >
                    <LogOut size={20} />

                    {!compact && (
                        <span>Sign out</span>
                    )}
                </button>
            </div>
        </aside>
    );
}
