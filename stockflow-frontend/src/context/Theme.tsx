import {
    createContext,
    useContext,
    useEffect,
    useState,
    type ReactNode
} from 'react';

import { Moon, Sun } from 'lucide-react';

// Theme context
const Theme = createContext({
    dark: false,
    toggle: () => {}
});

// Theme provider
export function ThemeProvider({
                                  children
                              }: {
    children: ReactNode;
}) {
    const [dark, setDark] = useState(
        () => localStorage.getItem('stockflow_theme') === 'dark'
    );

    useEffect(() => {
        const theme = dark ? 'dark' : 'light';

        document.documentElement.dataset.theme = theme;

        localStorage.setItem('stockflow_theme', theme);
    }, [dark]);

    const toggle = () => {
        setDark(previous => !previous);
    };

    return (
        <Theme.Provider value={{ dark, toggle }}>
            {children}
        </Theme.Provider>
    );
}

// Theme toggle button
export function ThemeToggle() {
    const { dark, toggle } = useContext(Theme);

    return (
        <button
            type="button"
            className="secondary theme-toggle"
            onClick={toggle}
            aria-label={
                dark
                    ? 'Switch to light mode'
                    : 'Switch to dark mode'
            }
            title={dark ? 'Light mode' : 'Dark mode'}
        >
            {dark ? <Sun size={19} /> : <Moon size={19} />}
        </button>
    );
}