
import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    Legend,
} from "recharts";

import { Warehouse } from "lucide-react";

interface WarehouseDistributionItem {
    warehouseId: number;
    warehouseName: string;
    totalProducts: number;
    totalUnits: number;
}

interface WarehouseDistributionChartProps {
    data: WarehouseDistributionItem[];
}

export default function WarehouseDistributionChart({
                                                       data,
                                                   }: WarehouseDistributionChartProps) {

    const chartData = data.map((warehouse) => ({
        id: warehouse.warehouseId,
        name: warehouse.warehouseName,
        products: warehouse.totalProducts,
        units: warehouse.totalUnits,
    }));

    return (
        <section className="dv5-panel">

            <div className="dv5-distribution-header">
                <Warehouse size={22} />

                <div>
                    <h3>Warehouse Distribution</h3>
                    <p>
                        Compare inventory across active warehouses.
                    </p>
                </div>
            </div>

            {chartData.length === 0 ? (
                <div className="dv5-state">
                    No warehouses available.
                </div>
            ) : (
                <div className="dv5-distribution-chart">
                    <ResponsiveContainer
                        width="100%"
                        height="100%"
                    >
                        <BarChart
                            data={chartData}
                            margin={{
                                top: 20,
                                right: 15,
                                left: 0,
                                bottom: 10,
                            }}
                        >
                            <CartesianGrid
                                strokeDasharray="3 3"
                                stroke="var(--sf-border)"
                                vertical={false}
                            />

                            <XAxis
                                dataKey="name"
                                stroke="var(--sf-muted)"
                                fontSize={12}
                            />

                            <YAxis
                                stroke="var(--sf-muted)"
                                allowDecimals={false}
                                fontSize={12}
                            />

                            <Tooltip
                                contentStyle={{
                                    backgroundColor:
                                        "var(--sf-surface)",
                                    border:
                                        "1px solid var(--sf-border)",
                                    borderRadius: 10,
                                    color: "var(--sf-text)",
                                }}
                            />

                            <Legend />

                            <Bar
                                dataKey="products"
                                name="Products"
                                fill="#6366f1"
                                radius={[6, 6, 0, 0]}
                            />

                            <Bar
                                dataKey="units"
                                name="Stock units"
                                fill="#14b8a6"
                                radius={[6, 6, 0, 0]}
                            />

                        </BarChart>
                    </ResponsiveContainer>
                </div>
            )}

        </section>
    );
}
