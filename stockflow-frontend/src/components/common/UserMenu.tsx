import {
    useEffect,
    useRef,
    useState,
} from "react";

import {
    ChevronDown,
    UserCircle,
    LogOut,
} from "lucide-react";

import { Link } from "react-router-dom";

import { useAuth } from "../../context/Auth";
import { StatusBadge } from "../ui";

export default function UserMenu() {
    const { user, logout } = useAuth();

    const [open, setOpen] = useState(false);

    const containerRef = useRef<HTMLDivElement>(null);
    const triggerRef = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        if (!open) return;

        const handlePointerDown = (
            event: PointerEvent
        ) => {
            if (
                event.target instanceof Node &&
                !containerRef.current?.contains(event.target)
            ) {
                setOpen(false);
            }
        };

        const handleKeyDown = (
            event: KeyboardEvent
        ) => {
            if (event.key === "Escape") {
                setOpen(false);
                triggerRef.current?.focus();
            }
        };

        document.addEventListener(
            "pointerdown",
            handlePointerDown
        );

        document.addEventListener(
            "keydown",
            handleKeyDown
        );

        return () => {
            document.removeEventListener(
                "pointerdown",
                handlePointerDown
            );

            document.removeEventListener(
                "keydown",
                handleKeyDown
            );
        };
    }, [open]);

    if (!user) return null;

    const initials = user.fullName
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((name) => name.charAt(0).toUpperCase())
        .join("");

    return (
        <div
            ref={containerRef}
            className="sf-user-menu"
            onBlur={(event) => {
                if (
                    !event.currentTarget.contains(
                        event.relatedTarget
                    )
                ) {
                    setOpen(false);
                }
            }}
        >
            <button
                ref={triggerRef}
                type="button"
                className="sf-user-trigger"
                aria-expanded={open}
                aria-controls="sf-account-panel"
                aria-label="Account options"
                onClick={() => {
                    setOpen((previous) => !previous);
                }}
            >
                <span className="sf-user-avatar">
                    {initials || "U"}
                </span>

                <span className="sf-user-summary">
                    <strong>{user.fullName}</strong>

                    <small>
                        {user.role.replace("ROLE_", "")}
                    </small>
                </span>

                <ChevronDown
                    size={16}
                    className="sf-user-chevron"
                />
            </button>

            {open && (
                <div
                    id="sf-account-panel"
                    className="sf-user-dropdown"
                >
                    <div className="sf-user-dropdown-info">
                        <strong>{user.fullName}</strong>

                        <span>{user.email}</span>

                        <StatusBadge status={user.role} />
                    </div>

                    <div className="sf-user-dropdown-actions">
                        <Link
                            to="/profile"
                            className="sf-user-dropdown-item"
                            onClick={() => setOpen(false)}
                        >
                            <UserCircle size={18} />
                            My profile
                        </Link>

                        <button
                            type="button"
                            className="sf-user-dropdown-item sf-user-logout"
                            onClick={() => {
                                setOpen(false);
                                logout();
                            }}
                        >
                            <LogOut size={18} />
                            Sign out
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}