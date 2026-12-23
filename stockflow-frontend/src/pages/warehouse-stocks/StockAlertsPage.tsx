import { Link } from "react-router-dom";

import {
    AlertTriangle,
    PackageX,
    ArrowLeft,
} from "lucide-react";

import { useAuth } from "../../context/Auth";
import { useWarehouse } from "../../context/WarehouseContext";

import {
    LoadingSpinner,
    ErrorState,
    EmptyState,
} from "../../components/ui";

import {
    useStockAlerts,
} from "../../features/warehouse-stocks/hooks/useWarehouseStocks";

import StockTable
    from "../../features/warehouse-stocks/components/StockTable";

interface Props {
    type: "low" | "out";
}

export default function StockAlertsPage({
                                            type,
                                        }: Props) {
    const { user } = useAuth();

    const {
        selectedWarehouseId,
        selectedWarehouse,
        loading,
    } = useWarehouse();

    const query = useStockAlerts(
        type,
        selectedWarehouseId,
        loading ? undefined : user?.role
    );

    if (loading || query.isPending) {
        return <LoadingSpinner />;
    }

    if (!query.data) {
        return (
            <ErrorState
                onRetry={() => {
                    void query.refetch();
                }}
            />
        );
    }

    const Icon =
        type === "low"
            ? AlertTriangle
            : PackageX;

    const stocks = query.data.filter((stock) =>
        type === "low"
            ? stock.quantity > 0 &&
            stock.quantity <= stock.minStock
            : stock.quantity === 0
    );

    return (
        <div className="ws-page">
            <Link
                className="wh-back"
                to="/warehouse-stocks"
            >
                <ArrowLeft size={17} />
                Back to inventory
            </Link>

            <header className="ws-header">
                <div>
                    <h1>
                        {type === "low"
                            ? "Low stock alerts"
                            : "Out-of-stock alerts"}
                    </h1>

                    <p>
                        {selectedWarehouse?.name ??
                            "All warehouses"}
                    </p>
                </div>

                <Icon size={32} />
            </header>

            <div className="ws-kpi">
                <span>Affected inventory records</span>
                <strong>{stocks.length}</strong>
            </div>

            {stocks.length === 0 ? (
                <EmptyState
                    title="No stock alerts"
                    description="No inventory records match this alert type."
                />
            ) : (
                <StockTable
                    stocks={stocks}
                    canManage
                    readOnly
                />
            )}
        </div>
    );
}