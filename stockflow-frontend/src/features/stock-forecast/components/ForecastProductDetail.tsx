import { Link } from "react-router-dom";
import { ArrowLeft, Info } from "lucide-react";
import type { ForecastProduct, ForecastScope } from "../forecast.types";
import { ForecastRiskBadge } from "./ForecastRiskBadge";
import { ForecastDemandChart } from "./ForecastDemandChart";
import { forecastPath, formatDate, formatUnits, MODEL_LABELS } from "../utils/forecastDomain";

export function ForecastProductDetail({ row, scope }: { row: ForecastProduct; scope: ForecastScope }) {
    const values = [
        { label: "On-hand stock", value: formatUnits(row.onHand) },
        { label: "Minimum stock", value: formatUnits(row.minimumStock) },
        { label: "Expected demand", value: formatUnits(row.expectedDemand) },
        { label: "Projected stock", value: formatUnits(row.projectedStock) },
        { label: "Estimated stockout", value: formatDate(row.estimatedStockoutDate) },
        { label: "Suggested reorder", value: formatUnits(row.suggestedReorder) },
    ];
    return (
        <>
            <section className="sfa-panel sfa-product-heading">
                <Link to={forecastPath({ warehouseId: scope.warehouseId, horizonDays: scope.horizonDays })}
                    className="sfa-detail-link"><ArrowLeft size={16} aria-hidden="true" /> All products</Link>
                <div className="sfa-panel-heading">
                    <div><h2>{row.productName}</h2><p>SKU {row.productSku} · Product #{row.productId}</p></div>
                    <ForecastRiskBadge risk={row.risk} />
                </div>
                {row.model === null && <div className="sfa-note-banner" role="status">
                    <Info size={18} aria-hidden="true" /><span>No predictive model yet. At least 28 observation days and 4 days with sales are required. Current stock indicators remain valid.</span>
                </div>}
                <dl className="sfa-product-metrics">
                    {values.map(value => <div key={value.label}><dt>{value.label}</dt><dd>{value.value}</dd></div>)}
                </dl>
            </section>
            <ForecastDemandChart row={row} />
            <section className="sfa-panel">
                <header className="sfa-panel-heading"><div><h2>Model and data quality</h2><p>Historical backtesting metrics, not a probability of future accuracy.</p></div></header>
                <dl className="sfa-product-metrics">
                    <div><dt>Forecast model</dt><dd>{row.model === null ? "Not available" : MODEL_LABELS[row.model]}</dd></div>
                    <div><dt>Observation days</dt><dd>{row.historyDays}</dd></div>
                    <div><dt>Days with sales</dt><dd>{row.nonzeroDays}</dd></div>
                    <div><dt>Daily MAE (units)</dt><dd>{formatUnits(row.validationMaeDaily)}</dd></div>
                    <div><dt>Weekly MAE (units)</dt><dd>{formatUnits(row.validationMaeWeekly)}</dd></div>
                    <div><dt>Validation folds</dt><dd>{row.validationFolds}</dd></div>
                </dl>
                <p className="sfa-note">MAE is the mean absolute backtesting error; smaller is better on the same product and scale. A reorder suggestion assumes the current stock and forecast, without supplier lead times or incoming orders. Review it before purchasing.</p>
            </section>
        </>
    );
}
