import type {
    InvoiceOption,
} from "../utils/invoiceUtils";

export interface InvoiceFilterValues {
    keyword: string;
    customerId: number;
    warehouseId: number;
}

export const EMPTY_INVOICE_FILTERS:
    InvoiceFilterValues = {
    keyword: "",
    customerId: 0,
    warehouseId: 0,
};

interface Props {
    filters: InvoiceFilterValues;
    customers: InvoiceOption[];
    warehouses: InvoiceOption[];

    onChange: (
        filters: InvoiceFilterValues
    ) => void;
}

export function InvoiceFilters({
                                   filters,
                                   customers,
                                   warehouses,
                                   onChange,
                               }: Props) {
    return (
        <div className="inv-filters">
            <input
                type="search"
                aria-label="Search invoices"
                placeholder="Search invoices..."
                maxLength={100}
                value={filters.keyword}
                onChange={(event) =>
                    onChange({
                        ...filters,
                        keyword: event.target.value,
                    })
                }
            />

            <select
                aria-label="Filter by customer"
                value={filters.customerId}
                onChange={(event) =>
                    onChange({
                        ...filters,
                        customerId: Number(
                            event.target.value
                        ),
                    })
                }
            >
                <option value={0}>
                    All customers
                </option>

                {customers.map((customer) => (
                    <option
                        key={customer.id}
                        value={customer.id}
                    >
                        {customer.name}
                    </option>
                ))}
            </select>

            <select
                aria-label="Filter by warehouse"
                value={filters.warehouseId}
                onChange={(event) =>
                    onChange({
                        ...filters,
                        warehouseId: Number(
                            event.target.value
                        ),
                    })
                }
            >
                <option value={0}>
                    All warehouses
                </option>

                {warehouses.map((warehouse) => (
                    <option
                        key={warehouse.id}
                        value={warehouse.id}
                    >
                        {warehouse.name}
                    </option>
                ))}
            </select>

            <button
                type="button"
                onClick={() =>
                    onChange({
                        ...EMPTY_INVOICE_FILTERS,
                    })
                }
            >
                Reset filters
            </button>
        </div>
    );
}