import {
    ResponsiveContainer,
    PieChart,
    Pie,
    Cell,
    Tooltip,
    Legend,
} from "recharts";

interface StockStatusChartProps {
    healthy: number;
    low: number;
    out: number;
}

export default function StockStatusChart({
                                             healthy,
                                             low,
                                             out,
                                         }: StockStatusChartProps) {
    const data = [
        {
            name: "Healthy",
            value: healthy,
            color: "#16a34a",
        },
        {
            name: "Low stock",
            value: low,
            color: "#f59e0b",
        },
        {
            name: "Out of stock",
            value: out,
            color: "#dc2626",
        },
    ];

    const total = healthy + low + out;

    return (
        <section className="dv5-panel">
            <div className="dv5-panel-heading">
                <h2>Stock status</h2>
                <p>Product availability</p>
            </div>

            {total === 0 ? (
                <div className="dv5-chart-empty">
                    No stock data available
                </div>
            ) : (
                <div className="dv5-chart">
                    <ResponsiveContainer
                        width="100%"
                        height="100%"
                    >
                        <PieChart>
                            <Pie
                                data={data}
                                dataKey="value"
                                nameKey="name"
                                innerRadius="55%"
                                outerRadius="80%"
                                paddingAngle={3}
                            >
                                {data.map((item) => (
                                    <Cell
                                        key={item.name}
                                        fill={item.color}
                                    />
                                ))}
                            </Pie>

                            <Tooltip />
                            <Legend />
                        </PieChart>
                    </ResponsiveContainer>
                </div>
            )}
        </section>
    );
}