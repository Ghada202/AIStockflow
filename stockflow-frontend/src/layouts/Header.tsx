import {
    Menu,
    PanelLeftClose,
    PanelLeftOpen,
} from "lucide-react";

import { useAuth } from "../context/Auth";
import { PERMISSIONS } from "../config/permissions";
import { ThemeToggle } from "../context/Theme";
import NotificationBell
    from "../features/notifications/components/NotificationBell";
import WarehouseSelector
    from "../components/common/WarehouseSelector";


import UserMenu
    from "../components/common/UserMenu";

interface HeaderProps {
    collapsed: boolean;
    isMobile: boolean;
    mobileOpen: boolean;
    onMenuToggle: () => void;
}

export default function Header({
                                   collapsed,
                                   isMobile,
                                   mobileOpen,
                                   onMenuToggle,
                               }: HeaderProps) {
    const { can } = useAuth();
    const ToggleIcon = isMobile
        ? Menu
        : collapsed
            ? PanelLeftOpen
            : PanelLeftClose;

    return (
        <header className="sf-header">
            <div className="sf-header-left">
                <button
                    type="button"
                    className="sf-header-icon"
                    onClick={onMenuToggle}
                    aria-label={
                        isMobile
                            ? "Toggle navigation"
                            : collapsed
                                ? "Expand sidebar"
                                : "Collapse sidebar"
                    }
                    aria-controls="stockflow-sidebar"
                    aria-expanded={
                        isMobile
                            ? mobileOpen
                            : !collapsed
                    }
                >
                    <ToggleIcon size={22} />
                </button>

                <span className="sf-workspace-label">
                Workspace
            </span>
            </div>

            <div className="sf-header-right">
                <div className="sf-header-warehouse">
                    <WarehouseSelector />
                </div>

                <ThemeToggle />

                {can(PERMISSIONS.NOTIFICATION_VIEW) && <NotificationBell />}

                <span
                    className="sf-header-divider"
                    aria-hidden="true"
                />

                <UserMenu />
            </div>
        </header>
    );
}
