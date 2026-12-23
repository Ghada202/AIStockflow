import {
    Warehouse,
    LoaderCircle,
    RefreshCw,
    AlertCircle,
} from "lucide-react";

import {
    useWarehouse,
} from "../../context/WarehouseContext";

export default function WarehouseSelector() {
    const {
        warehouses,
        selection,
        loading,
        isError,
        isFetching,
        selectWarehouse,
        selectAllWarehouses,
        refreshWarehouses,
    } = useWarehouse();

    if (loading) {
        return (
            <div className="warehouse-selector">
                <LoaderCircle
                    size={18}
                    className="animate-spin"
                />

                <span>Loading warehouses...</span>
            </div>
        );
    }

    if (isError) {
        return (
            <div className="warehouse-selector warehouse-selector-error">
                <AlertCircle size={18} />

                <span>Warehouses unavailable</span>

                <button
                    type="button"
                    className="secondary"
                    aria-label="Retry loading warehouses"
                    disabled={isFetching}
                    onClick={() => {
                        void refreshWarehouses();
                    }}
                >
                    <RefreshCw
                        size={16}
                        className={
                            isFetching
                                ? "animate-spin"
                                : ""
                        }
                    />
                </button>
            </div>
        );
    }

    if (warehouses.length === 0) {
        return (
            <div className="warehouse-selector">
                <Warehouse size={18} />

                <span>No active warehouse</span>
            </div>
        );
    }

    return (
        <div className="warehouse-selector">

            <Warehouse
                size={19}
                className="warehouse-selector-icon"
            />

            <select
                aria-label="Select warehouse"
                value={
                    selection === null
                        ? ""
                        : String(selection)
                }
                onChange={event => {
                    const value = event.target.value;

                    if (value === "all") {
                        selectAllWarehouses();
                    } else {
                        selectWarehouse(Number(value));
                    }
                }}
            >
                <option value="all">
                    All warehouses
                </option>

                {warehouses.map(warehouse => (
                    <option
                        key={warehouse.id}
                        value={warehouse.id}
                    >
                        {warehouse.name}
                        {" — "}
                        {warehouse.code}
                        {warehouse.defaultWarehouse
                            ? " (Default)"
                            : ""}
                    </option>
                ))}
            </select>

        </div>
    );
}