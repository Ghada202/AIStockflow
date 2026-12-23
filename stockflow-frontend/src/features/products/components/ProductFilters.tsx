
import SearchInput from "../../../components/ui/SearchInput";

import type {
    ProductStatusFilter,
} from "../utils/productUtils";

interface Props {
    search: string;
    status: ProductStatusFilter;
    categoryId: number | null;

    categories: {
        id: number;
        name: string;
    }[];

    onSearchChange: (value: string) => void;
    onStatusChange: (value: ProductStatusFilter) => void;
    onCategoryChange: (value: number | null) => void;
}

export default function ProductFilters({
                                           search,
                                           status,
                                           categoryId,
                                           categories,
                                           onSearchChange,
                                           onStatusChange,
                                           onCategoryChange,
                                       }: Props) {
    return (
        <div className="pd-filters">
            <SearchInput
                value={search}
                onChange={onSearchChange}
                placeholder="Search name, SKU or barcode..."
            />

            <select
                aria-label="Product status"
                value={status}
                onChange={(event) =>
                    onStatusChange(
                        event.target.value as ProductStatusFilter
                    )
                }
            >
                <option value="all">All statuses</option>
                <option value="active">Active</option>
                <option value="archived">Archived</option>
                <option value="healthy">In stock</option>
                <option value="low">Low stock</option>
                <option value="out">Out of stock</option>
            </select>

            <select
                aria-label="Product category"
                value={categoryId ?? ""}
                onChange={(event) =>
                    onCategoryChange(
                        event.target.value
                            ? Number(event.target.value)
                            : null
                    )
                }
            >
                <option value="">All categories</option>

                {categories.map((category) => (
                    <option
                        key={category.id}
                        value={category.id}
                    >
                        {category.name}
                    </option>
                ))}
            </select>
        </div>
    );
}
