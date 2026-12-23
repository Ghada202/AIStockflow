import { Search } from "lucide-react";

import type {
    WarehouseFilter,
} from "../hooks/useWarehouses";

interface WarehouseFiltersProps {
    search: string;
    filter: WarehouseFilter;
    onSearchChange: (value: string) => void;
    onFilterChange: (value: WarehouseFilter) => void;
}

export default function WarehouseFilters({
                                             search,
                                             filter,
                                             onSearchChange,
                                             onFilterChange,
                                         }: WarehouseFiltersProps) {
    return (
        <div className="wh-filters">
            <div className="wh-search">
                <Search size={18} />

                <input
                    value={search}
                    onChange={(event) =>
                        onSearchChange(event.target.value)
                    }
                    placeholder="Search by name, code or city..."
                    aria-label="Search warehouses"
                />
            </div>

            <div className="wh-tabs">
                {(["active", "archived", "all"] as const)
                    .map((item) => (
                        <button
                            key={item}
                            type="button"
                            aria-pressed={filter === item}
                            className={
                                filter === item
                                    ? "wh-tab selected"
                                    : "wh-tab"
                            }
                            onClick={() =>
                                onFilterChange(item)
                            }
                        >
                            {item.charAt(0).toUpperCase() +
                                item.slice(1)}
                        </button>
                    ))}
            </div>
        </div>
    );
}