import type { ForecastDayPoint, ForecastProduct } from "../forecast.types";
import { formatDate, formatUnits } from "../utils/forecastDomain";

function Series({ points, label, kind, max }: {
    points: ForecastDayPoint[]; label: string; kind: "actual" | "prediction"; max: number;
}) {
    if (points.length === 0) return null;
    return (
        <div className="sfa-series" style={{ flex: points.length, minWidth: Math.max(180, points.length * 7) }}>
            <div className={`sfa-bars sfa-bars-${kind}`} aria-hidden="true">
                {points.map(point => (
                    <div className="sfa-bar-slot" key={point.date} title={`${point.date}: ${formatUnits(point.quantity)} units`}>
                        <div className="sfa-bar" style={{ height: `${(point.quantity / max) * 100}%` }} />
                    </div>
                ))}
            </div>
            <div className="sfa-series-range">
                <span>{formatDate(points[0]?.date ?? null)}</span>
                <span>{formatDate(points[points.length - 1]?.date ?? null)}</span>
            </div>
            <strong>{label}</strong>
        </div>
    );
}

export function ForecastDemandChart({ row }: { row: ForecastProduct }) {
    const max = Math.max(1, ...row.history.map(point => point.quantity), ...row.forecast.map(point => point.quantity));
    // Both series share the same zero-based scale; no missing day is invented.
    const maxRounded = Math.ceil(max);
    const rows = [
        ...row.history.map(point => ({ ...point, source: "Observed" })),
        ...row.forecast.map(point => ({ ...point, source: "Predicted" })),
    ];
    return (
        <section className="sfa-panel">
            <header className="sfa-panel-heading">
                <div><h2>Daily demand</h2><p>Confirmed sales history versus predicted demand, in units per day.</p></div>
            </header>
            {rows.length === 0 ? <p className="sfa-empty-inline">No complete-day sales history is available for this product.</p> : (
                <>
                    <div className="sfa-chart-legend">
                        {row.history.length > 0 && <span><i className="sfa-legend-actual" /> Observed sales</span>}
                        {row.forecast.length > 0 && <span><i className="sfa-legend-prediction" /> Predicted demand</span>}
                    </div>
                    <p className="sfa-mobile-hint">Scroll horizontally to see the forecast dates.</p>
                    <div className="sfa-chart-scroll" tabIndex={0} role="region" aria-label="Daily demand chart; scroll to view dates">
                        <div className="sfa-chart-body" aria-hidden="true">
                            <div className="sfa-chart-axis"><span>{formatUnits(maxRounded)}</span><span>{formatUnits(maxRounded / 2)}</span><span>0</span></div>
                            <Series points={row.history} kind="actual" label="Historical complete days" max={maxRounded} />
                            <Series points={row.forecast} kind="prediction" label="Forecast from tomorrow" max={maxRounded} />
                        </div>
                    </div>
                    <details className="sfa-series-details">
                        <summary>View daily values ({rows.length} days)</summary>
                        <div className="sfa-table-scroll" role="region" aria-label="Daily demand values" tabIndex={0}>
                            <table className="sfa-table">
                                <thead><tr><th scope="col">Date</th><th scope="col">Series</th><th scope="col">Units</th></tr></thead>
                                <tbody>{rows.map(point => <tr key={point.source + point.date}>
                                    <td>{formatDate(point.date)}</td><td>{point.source}</td><td>{formatUnits(point.quantity)}</td>
                                </tr>)}</tbody>
                            </table>
                        </div>
                    </details>
                </>
            )}
            <p className="sfa-note">Today is omitted from both series: history uses completed days and the forecast starts tomorrow.</p>
        </section>
    );
}
