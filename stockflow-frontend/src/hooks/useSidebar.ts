import {
    useCallback,
    useEffect,
    useState,
} from "react";

const STORAGE_KEY = "stockflow_sidebar_collapsed";
const MOBILE_QUERY = "(max-width: 1023px)";

function readCollapsedPreference(): boolean {
    try {
        return localStorage.getItem(STORAGE_KEY) === "true";
    } catch {
        return false;
    }
}

export function useSidebar() {
    const [collapsed, setCollapsed] = useState(
        readCollapsedPreference
    );

    const [mobileOpen, setMobileOpen] = useState(false);

    const [isMobile, setIsMobile] = useState(
        () => window.matchMedia(MOBILE_QUERY).matches
    );

    useEffect(() => {
        const media = window.matchMedia(MOBILE_QUERY);

        const handleChange = (
            event: MediaQueryListEvent
        ) => {
            setIsMobile(event.matches);
            setMobileOpen(false);
        };

        media.addEventListener("change", handleChange);

        return () => {
            media.removeEventListener(
                "change",
                handleChange
            );
        };
    }, []);

    useEffect(() => {
        try {
            localStorage.setItem(
                STORAGE_KEY,
                String(collapsed)
            );
        } catch {
            // The layout still works without storage.
        }
    }, [collapsed]);

    const toggleSidebar = useCallback(() => {
        if (isMobile) {
            setMobileOpen((previous) => !previous);
        } else {
            setCollapsed((previous) => !previous);
        }
    }, [isMobile]);

    const closeMobileSidebar = useCallback(() => {
        setMobileOpen(false);
    }, []);

    useEffect(() => {
        if (!mobileOpen || !isMobile) return;

        const handleKeyDown = (
            event: KeyboardEvent
        ) => {
            if (event.key === "Escape") {
                setMobileOpen(false);
            }
        };

        document.addEventListener(
            "keydown",
            handleKeyDown
        );

        return () => {
            document.removeEventListener(
                "keydown",
                handleKeyDown
            );
        };
    }, [mobileOpen, isMobile]);

    return {
        collapsed,
        mobileOpen,
        isMobile,
        toggleSidebar,
        closeMobileSidebar,
    };
}