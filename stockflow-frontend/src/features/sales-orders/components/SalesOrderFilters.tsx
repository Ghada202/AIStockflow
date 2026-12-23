import type {
    SalesStatus,
} from "../../../types/commercial";

import type {
    SalesOption,
} from "../utils/salesValidation";

export interface SalesFilters {
    keyword: string;
    status: SalesStatus | "";
    customerId: number;
    warehouseId: number;
}

export const EMPTY_SALES_FILTERS: SalesFilters = {
    keyword: "",
    status: "",
    customerId: 0,
    warehouseId: 0,
};

interface Props {
    filters: SalesFilters;
    customers: SalesOption[];
    warehouses: SalesOption[];

    onChange: (filters: SalesFilters) => void;
}

export function SalesOrderFilters({
                                      filters,
                                      customers,
                                      warehouses,
                                      onChange,
                                  }: Props) {
    return (
        <div className="so-filters">
            <input
                type="search"
                aria-label="Search sales orders"
                placeholder="Search sales orders..."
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
                aria-label="Sales status"
                value={filters.status}
                onChange={(event) =>
                    onChange({
                        ...filters,
                        status: event.target.value as
                            SalesStatus | "",
                    })
                }
            >
                <option value="">All statuses</option>
                <option value="DRAFT">Draft</option>
                <option value="CONFIRMED">Confirmed</option>
                <option value="CANCELLED">Cancelled</option>
            </select>

            <select
                aria-label="Customer"
                value={filters.customerId}
                onChange={(event) =>
                    onChange({
                        ...filters,
                        customerId:
                            Number(event.target.value),
                    })
                }
            >
                <option value={0}>All customers</option>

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
                aria-label="Warehouse"
                value={filters.warehouseId}
                onChange={(event) =>
                    onChange({
                        ...filters,
                        warehouseId:
                            Number(event.target.value),
                    })
                }
            >
                <option value={0}>All warehouses</option>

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
                        ...EMPTY_SALES_FILTERS,
                    })
                }
            >
                Reset filters
            </button>
        </div>
    );
}