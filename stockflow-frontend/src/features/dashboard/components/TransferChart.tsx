import {
    ResponsiveContainer,
    BarChart,
    Bar,
    Cell,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
} from "recharts";

import type {
    TransferStatsResponse,
} from "../../../types/dashboard.types";

export default function TransferChart({
                                          data,
                                      }: {
    data: TransferStatsResponse;
}) {
    const chartData = [
        {
            name: "Pending",
            value: data.pendingTransfers,
            color: "#f59e0b",
        },
        {
            name: "Completed",
            value: data.completedTransfers,
            color: "#16a34a",
        },
        {
            name: "Cancelled",
            value: data.cancelledTransfers,
            color: "#dc2626",
        },
    ];

    return (
        <section className="dv5-panel">
            <div className="dv5-panel-heading">
                <h2>Stock transfers</h2>

                <p>
                    {data.totalTransfers} total transfers
                </p>
            </div>

            <div className="dv5-chart">
                <ResponsiveContainer
                    width="100%"
                    height="100%"
                >
                    <BarChart data={chartData}>
                        <CartesianGrid
                            strokeDasharray="3 3"
                            vertical={false}
                        />

                        <XAxis dataKey="name" />

                        <YAxis allowDecimals={false} />

                        <Tooltip />

                        <Bar
                            dataKey="value"
                            name="Transfers"
                            radius={[6, 6, 0, 0]}
                            maxBarSize={65}
                        >
                            {chartData.map((item) => (
                                <Cell
                                    key={item.name}
                                    fill={item.color}
                                />
                            ))}
                        </Bar>
                    </BarChart>
                </ResponsiveContainer>
            </div>
        </section>
    );
}