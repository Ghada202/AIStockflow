import { AlertTriangle, PackageX, Layers, PackagePlus, Activity } from "lucide-react";
import type { StockForecastResponse } from "../forecast.types";
import { formatUnits } from "../utils/forecastDomain";

export function ForecastKpis({ result }: { result: StockForecastResponse }) {
    const s = result.summary;
    const percent = s.totalProducts === 0 ? 0 : Math.round(s.forecastedProducts / s.totalProducts * 100);
    const cards = [
        { label: "Out of stock", value: s.outOfStock, note: "Currently unavailable", icon: PackageX, tone: "danger" },
        { label: "Stockout risk", value: s.stockoutRisk, note: `Within the next ${result.horizonDays} days`, icon: AlertTriangle, tone: "warning" },
        { label: "At / below minimum", value: s.belowMinimum, note: "Observed or projected", icon: Layers, tone: "amber" },
        { label: "Reorder candidates", value: s.reorderCandidates, note: "Suggested, not ordered", icon: PackagePlus, tone: "teal" },
    ] as const;
    return (
        <div className="sfa-kpi-grid" aria-label="Warehouse forecast key indicators">
            {cards.map(({ label, value, note, icon: Icon, tone }) => (
                <div className={`sfa-kpi sfa-tone-${tone}`} key={label}>
                    <div className="sfa-kpi-label"><span>{label}</span><Icon size={19} aria-hidden="true" /></div>
                    <strong>{formatUnits(value)}</strong>
                    <p>{note}</p>
                </div>
            ))}
            <div className="sfa-kpi sfa-tone-blue">
                <div className="sfa-kpi-label"><span>Model coverage</span><Activity size={19} aria-hidden="true" /></div>
                <strong>{s.totalProducts === 0 ? "—" : percent + "%"}</strong>
                <p>{s.forecastedProducts} of {s.totalProducts} products forecasted</p>
                <progress aria-label="Products with a forecast model" value={s.forecastedProducts}
                    max={Math.max(1, s.totalProducts)} />
            </div>
        </div>
    );
}
