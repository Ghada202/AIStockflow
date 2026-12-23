
import { Warehouse } from "lucide-react";

import { useAuth } from "../../../context/Auth";

import LoadingSpinner from "../../../components/ui/LoadingSpinner";
import ErrorState from "../../../components/ui/ErrorState";
import EmptyState from "../../../components/ui/EmptyState";
import StatusBadge from "../../../components/ui/StatusBadge";

import {
    useProductWarehouseStocks,
} from "../hooks/useProducts";

import {
    formatNumber,
} from "../../dashboard/utils/formatters";

interface Props {
    productId: number;
}

export default function ProductWarehouseStock({
                                                  productId,
                                              }: Props) {
    const { user } = useAuth();

    const query = useProductWarehouseStocks(
        productId,
        user?.role
    );

    if (query.isLoading) {
        return <LoadingSpinner />;
    }

    if (query.isError) {
        return (
            <ErrorState
                message="Unable to load warehouse distribution."
                onRetry={() => void query.refetch()}
            />
        );
    }

    const stocks = query.data ?? [];

    const total = stocks.reduce(
        (sum, stock) => sum + stock.quantity,
        0
    );

    return (
        <section className="pd-panel">
            <h2>
                <Warehouse size={20} />
                Warehouse distribution
            </h2>

            <p className="pd-help">
                Physical inventory across warehouse locations.
            </p>

            {stocks.length === 0 ? (
                <EmptyState
                    title="No warehouse stock"
                    description="This product has no warehouse stock records."
                />
            ) : (
                <>
                    <div className="pd-distribution-total">
                        <span>Total distributed units</span>
                        <strong>{formatNumber(total)}</strong>
                    </div>

                    {stocks.map((stock) => {
                        const percentage =
                            total > 0
                                ? stock.quantity / total * 100
                                : 0;

                        return (
                            <div
                                className="pd-distribution-row"
                                key={stock.id}
                            >
                                <div className="pd-distribution-heading">
                                    <div>
                                        <strong>
                                            {stock.warehouseName}
                                        </strong>

                                        <small>
                                            {stock.warehouseCode}
                                        </small>
                                    </div>

                                    <strong>
                                        {formatNumber(stock.quantity)}
                                        {" units"}
                                    </strong>
                                </div>

                                <div
                                    className="pd-progress"
                                    role="progressbar"
                                    aria-label={stock.warehouseName}
                                    aria-valuemin={0}
                                    aria-valuemax={100}
                                    aria-valuenow={Math.round(percentage)}
                                >
                                    <div
                                        style={{
                                            width: `${percentage}%`,
                                        }}
                                    />
                                </div>

                                <div className="pd-distribution-heading">
                                    <small>
                                        Minimum: {stock.minStock}
                                    </small>

                                    <StatusBadge
                                        status={stock.stockStatus}
                                    />
                                </div>
                            </div>
                        );
                    })}
                </>
            )}
        </section>
    );
}
