import {
    RefreshCw,
    Warehouse,
} from "lucide-react";

import {
    useWarehouse,
} from "../../../context/WarehouseContext";

import {
    formatDateTime,
} from "../utils/formatters";

interface DashboardHeaderProps {
    title: string;
    description: string;
    generatedAt?: string;
    refreshing?: boolean;
    onRefresh: () => void;
}

export default function DashboardHeader({
                                            title,
                                            description,
                                            generatedAt,
                                            refreshing = false,
                                            onRefresh,
                                        }: DashboardHeaderProps) {
    const {
        selectedWarehouse,
        isGlobalView,
    } = useWarehouse();

    return (
        <div className="dv5-header">
            <div>
                <h1>{title}</h1>

                <p>{description}</p>

                {generatedAt && (
                    <small>
                        Updated: {formatDateTime(generatedAt)}
                    </small>
                )}
            </div>

            <div className="dv5-header-actions">
                <span className="dv5-scope">
                    <Warehouse size={17} />

                    {isGlobalView
                        ? "All warehouses"
                        : selectedWarehouse?.name ??
                        "No warehouse selected"}
                </span>

                <button
                    type="button"
                    className="dv5-refresh"
                    disabled={refreshing}
                    onClick={onRefresh}
                >
                    <RefreshCw
                        size={17}
                        className={
                            refreshing ? "dv5-spin" : ""
                        }
                    />

                    Refresh
                </button>
            </div>
        </div>
    );
}