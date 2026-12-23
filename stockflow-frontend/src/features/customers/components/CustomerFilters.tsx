export type CustomerStatusFilter =
    | "ALL"
    | "ACTIVE"
    | "ARCHIVED";

interface CustomerFiltersProps {
    keyword: string;
    status: CustomerStatusFilter;

    onKeywordChange: (value: string) => void;

    onStatusChange: (
        value: CustomerStatusFilter
    ) => void;
}

export function CustomerFilters({
                                    keyword,
                                    status,
                                    onKeywordChange,
                                    onStatusChange,
                                }: CustomerFiltersProps) {
    return (
        <div className="customer-filters">
            <input
                type="search"
                className="customer-input"
                placeholder="Search customers..."
                aria-label="Search customers"
                value={keyword}
                maxLength={100}
                onChange={(event) =>
                    onKeywordChange(event.target.value)
                }
            />

            <select
                className="customer-input"
                aria-label="Filter customer status"
                value={status}
                onChange={(event) =>
                    onStatusChange(
                        event.target.value as CustomerStatusFilter
                    )
                }
            >
                <option value="ALL">
                    All statuses
                </option>

                <option value="ACTIVE">
                    Active customers
                </option>

                <option value="ARCHIVED">
                    Archived customers
                </option>
            </select>

            <button
                type="button"
                className="customer-button customer-button-secondary"
                onClick={() => {
                    onKeywordChange("");
                    onStatusChange("ALL");
                }}
            >
                Reset filters
            </button>
        </div>
    );
}