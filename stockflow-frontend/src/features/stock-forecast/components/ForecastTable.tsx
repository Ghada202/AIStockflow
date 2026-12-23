import { useMemo, useState, useId } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import type { ForecastProduct, ForecastRisk, ForecastScope } from "../forecast.types";
import { forecastPath, formatDate, formatUnits, matchesProduct, RISK_LABELS, RISK_ORDER } from "../utils/forecastDomain";
import { ForecastRiskBadge } from "./ForecastRiskBadge";
import { ForecastEmpty } from "./ForecastStatus";

export function ForecastRows({ rows, scope, compact = false }: {
    rows: readonly ForecastProduct[]; scope: ForecastScope; compact?: boolean;
}) {
    return (
        <>
        <p className="sfa-mobile-hint">Scroll horizontally to see all columns.</p>
        <div className="sfa-table-scroll" tabIndex={0} role="region" aria-label="Stock forecast results">
            <table className="sfa-table">
                <thead><tr>
                    <th scope="col">Product</th><th scope="col">Risk</th><th scope="col">On hand</th>
                    {!compact && <th scope="col">Minimum</th>}
                    <th scope="col">Expected demand</th>
                    {!compact && <th scope="col">Projected stock</th>}
                    <th scope="col">Stockout date</th><th scope="col">Suggested reorder</th>
                </tr></thead>
                <tbody>{rows.map(row => (
                    <tr key={row.productId}>
                        <td><Link className="sfa-product-link" to={forecastPath({ ...scope, productId: row.productId })}
                            aria-label={`View forecast for ${row.productName}`}>{row.productName}</Link><small>{row.productSku}</small></td>
                        <td><ForecastRiskBadge risk={row.risk} /></td>
                        <td>{formatUnits(row.onHand)}</td>
                        {!compact && <td>{formatUnits(row.minimumStock)}</td>}
                        <td>{formatUnits(row.expectedDemand)}</td>
                        {!compact && <td>{formatUnits(row.projectedStock)}</td>}
                        <td>{formatDate(row.estimatedStockoutDate)}</td>
                        <td className={(row.suggestedReorder ?? 0) > 0 ? "sfa-reorder" : undefined}>{formatUnits(row.suggestedReorder)}</td>
                    </tr>
                ))}</tbody>
            </table>
        </div>
        </>
    );
}

const PAGE_SIZE = 20;
export function ForecastTable({ rows, scope }: { rows: ForecastProduct[]; scope: ForecastScope }) {
    const uid = useId();
    const [keyword, setKeyword] = useState("");
    const [risk, setRisk] = useState<ForecastRisk | "ALL">("ALL");
    const [page, setPage] = useState(1);
    const filtered = useMemo(() => rows.filter(row => matchesProduct(row, keyword) &&
        (risk === "ALL" || risk === row.risk)), [rows, keyword, risk]);
    const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
    const current = Math.min(page, pages);
    const sliced = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
    return (
        <section className="sfa-panel">
            <header className="sfa-panel-heading">
                <div><h2>Product forecasts</h2><p>Forecasts sorted by stock risk. All quantities are in product units.</p></div>
                <span>{filtered.length} / {rows.length} products</span>
            </header>
            <div className="sfa-table-controls">
                <div className="sfa-field">
                    <label htmlFor={uid + "-results"}>Search results</label>
                    <div className="sfa-search"><Search size={16} aria-hidden="true" /><input id={uid + "-results"}
                        type="search" placeholder="Name or SKU" value={keyword}
                        onChange={event => { setKeyword(event.target.value); setPage(1); }} /></div>
                </div>
                <div className="sfa-field">
                    <label htmlFor={uid + "-risk"}>Risk filter</label>
                    <select id={uid + "-risk"} value={risk} onChange={event => {
                        const value = event.target.value;
                        if (value === "ALL" || (RISK_ORDER as readonly string[]).includes(value)) {
                            setRisk(value as ForecastRisk | "ALL"); setPage(1);
                        }
                    }}>
                        <option value="ALL">All risk levels</option>
                        {RISK_ORDER.map(item => <option key={item} value={item}>{RISK_LABELS[item]}</option>)}
                    </select>
                </div>
            </div>
            {!sliced.length ? <ForecastEmpty message="No products match the current filters." /> :
                <ForecastRows rows={sliced} scope={scope} />}
            {filtered.length > PAGE_SIZE && <div className="sfa-pagination">
                <button className="sfa-button" type="button" disabled={current === 1} onClick={() => setPage(current - 1)}>
                    <ChevronLeft size={16} aria-hidden="true" /> Previous
                </button>
                <span>Page {current} of {pages}</span>
                <button className="sfa-button" type="button" disabled={current === pages} onClick={() => setPage(current + 1)}>
                    Next <ChevronRight size={16} aria-hidden="true" />
                </button>
            </div>}
            <p className="sfa-note">— means a value is unavailable or no stockout date is estimated; it is not zero.</p>
        </section>
    );
}
