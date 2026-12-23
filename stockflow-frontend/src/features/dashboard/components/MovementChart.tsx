import {
    ResponsiveContainer,
    AreaChart,
    Area,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
} from "recharts";

import type {
    DailyMovementResponse,
} from "../../../types/dashboard.types";

import {
    formatDate,
} from "../utils/formatters";

interface MovementChartProps {
    data: DailyMovementResponse[];
}

export default function MovementChart({
                                          data,
                                      }: MovementChartProps) {
    const chartData = data.map((item) => ({
        ...item,
        label: formatDate(item.date),
    }));

    return (
        <section className="dv5-panel">
            <div className="dv5-panel-heading">
                <h2>Stock movements</h2>
                <p>Inventory movement trends</p>
            </div>

            {chartData.length === 0 ? (
                <div className="dv5-chart-empty">
                    No movements available
                </div>
            ) : (
                <div className="dv5-chart">
                    <ResponsiveContainer
                        width="100%"
                        height="100%"
                    >
                        <AreaChart data={chartData}>
                            <CartesianGrid
                                strokeDasharray="3 3"
                                vertical={false}
                                stroke="var(--sf-border, #e2e8f0)"
                            />

                            <XAxis
                                dataKey="label"
                                tick={{ fontSize: 12 }}
                            />

                            <YAxis
                                allowDecimals={false}
                                tick={{ fontSize: 12 }}
                            />

                            <Tooltip />

                            <Legend />

                            <Area
                                type="monotone"
                                dataKey="entries"
                                name="Entries"
                                stroke="#2563eb"
                                fill="#2563eb"
                                fillOpacity={0.12}
                                strokeWidth={2}
                            />

                            <Area
                                type="monotone"
                                dataKey="exits"
                                name="Exits"
                                stroke="#16a34a"
                                fill="#16a34a"
                                fillOpacity={0.10}
                                strokeWidth={2}
                            />

                            <Area
                                type="monotone"
                                dataKey="transferredUnits"
                                name="Transfers"
                                stroke="#7c3aed"
                                fill="#7c3aed"
                                fillOpacity={0.08}
                                strokeWidth={2}
                            />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>
            )}
        </section>
    );
}