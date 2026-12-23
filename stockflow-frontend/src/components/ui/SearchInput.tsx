import { Search, X } from "lucide-react";

import { cn } from "../../lib/utils";

export interface SearchInputProps {
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    ariaLabel?: string;
    disabled?: boolean;
    className?: string;
}

export default function SearchInput({
                                        value,
                                        onChange,
                                        placeholder = "Search...",
                                        ariaLabel = "Search",
                                        disabled = false,
                                        className,
                                    }: SearchInputProps) {
    return (
        <div
            className={cn(
                "sf-search",
                className
            )}
        >
            <Search
                size={19}
                className="sf-search-icon"
                aria-hidden="true"
            />

            <input
                type="search"
                value={value}
                disabled={disabled}
                placeholder={placeholder}
                aria-label={ariaLabel}
                onChange={(event) =>
                    onChange(event.target.value)
                }
                className="sf-search-input"
            />

            {value && (
                <button
                    type="button"
                    disabled={disabled}
                    aria-label="Clear search"
                    className="sf-search-clear"
                    onClick={() => onChange("")}
                >
                    <X size={17} />
                </button>
            )}
        </div>
    );
}