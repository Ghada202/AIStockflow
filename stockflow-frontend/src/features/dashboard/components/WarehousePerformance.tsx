import {
    formatCurrency,
    formatNumber,
} from "../utils/formatters";

interface WarehouseRow {
    warehouseId: number;
    warehouseCode: string;
    warehouseName: string;
    totalProducts: number;
    totalUnits: number;
    lowStockProducts: number;
    outOfStockProducts: number;
    totalStockValue?: number;
}

interface WarehousePerformanceProps {
    data: WarehouseRow[];
    showFinancial?: boolean;
}

export default function WarehousePerformance({
                                                 data,
                                                 showFinancial = false,
                                             }: WarehousePerformanceProps) {
    return (
        <section className="dv5-panel">
            <div className="dv5-panel-heading">
                <h2>Warehouse performance</h2>
                <p>Inventory distribution by warehouse</p>
            </div>

            <div className="dv5-table-wrapper">
                <table className="dv5-table">
                    <thead>
                    <tr>
                        <th>Warehouse</th>
                        <th>Products</th>
                        <th>Units</th>
                        <th>Low stock</th>
                        <th>Out of stock</th>

                        {showFinancial && (
                            <th>Stock value</th>
                        )}
                    </tr>
                    </thead>

                    <tbody>
                    {data.map((warehouse) => (
                        <tr key={warehouse.warehouseId}>
                            <td>
                                <strong>
                                    {warehouse.warehouseName}
                                </strong>

                                <small>
                                    {warehouse.warehouseCode}
                                </small>
                            </td>

                            <td>
                                {formatNumber(
                                    warehouse.totalProducts
                                )}
                            </td>

                            <td>
                                {formatNumber(
                                    warehouse.totalUnits
                                )}
                            </td>

                            <td className="dv5-warning-text">
                                {warehouse.lowStockProducts}
                            </td>

                            <td className="dv5-danger-text">
                                {warehouse.outOfStockProducts}
                            </td>

                            {showFinancial && (
                                <td>
                                    {warehouse.totalStockValue
                                    !== undefined
                                        ? formatCurrency(
                                            warehouse.totalStockValue
                                        )
                                        : "—"}
                                </td>
                            )}
                        </tr>
                    ))}

                    {data.length === 0 && (
                        <tr>
                            <td
                                colSpan={
                                    showFinancial ? 6 : 5
                                }
                            >
                                No warehouses available
                            </td>
                        </tr>
                    )}
                    </tbody>
                </table>
            </div>
        </section>
    );
}