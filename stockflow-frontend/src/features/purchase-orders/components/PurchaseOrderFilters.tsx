import {
    PurchaseStatus,
} from "../../../types/commercial";

export interface PurchaseOption {
    id: number;
    name: string;
}

export interface PurchaseFilters {
    keyword: string;
    status: PurchaseStatus | "";
    warehouseId: number;
    supplierId: number;
}

export const EMPTY_PURCHASE_FILTERS:
    PurchaseFilters = {
    keyword: "",
    status: "",
    warehouseId: 0,
    supplierId: 0,
};

interface Props {
    filters: PurchaseFilters;
    suppliers: PurchaseOption[];
    warehouses: PurchaseOption[];

    onChange: (filters: PurchaseFilters) => void;
}

export function PurchaseOrderFilters({
                                         filters,
                                         suppliers,
                                         warehouses,
                                         onChange,
                                     }: Props) {
    return (
        <div className="po-filters">
            <input
                type="search"
                aria-label="Search purchase orders"
                placeholder="Search purchase orders..."
                value={filters.keyword}
                maxLength={100}
                onChange={(event) =>
                    onChange({
                        ...filters,
                        keyword: event.target.value,
                    })
                }
            />

            <select
                aria-label="Purchase status"
                value={filters.status}
                onChange={(event) =>
                    onChange({
                        ...filters,
                        status: event.target.value as
                            PurchaseStatus | "",
                    })
                }
            >
                <option value="">All statuses</option>

                {Object.values(PurchaseStatus).map(
                    (status) => (
                        <option key={status} value={status}>
                            {status.replaceAll("_", " ")}
                        </option>
                    )
                )}
            </select>

            <select
                aria-label="Warehouse"
                value={filters.warehouseId}
                onChange={(event) =>
                    onChange({
                        ...filters,
                        warehouseId: Number(event.target.value),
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

            <select
                aria-label="Supplier"
                value={filters.supplierId}
                onChange={(event) =>
                    onChange({
                        ...filters,
                        supplierId: Number(event.target.value),
                    })
                }
            >
                <option value={0}>All suppliers</option>

                {suppliers.map((supplier) => (
                    <option
                        key={supplier.id}
                        value={supplier.id}
                    >
                        {supplier.name}
                    </option>
                ))}
            </select>

            <button
                type="button"
                onClick={() =>
                    onChange({ ...EMPTY_PURCHASE_FILTERS })
                }
            >
                Reset
            </button>
        </div>
    );
}