import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, TrendingUp } from "lucide-react";
import { useForecastAccess, useForecastWarehouses, useStockForecast } from "../hooks/useStockForecast";
import { ForecastControls } from "./ForecastControls";
import { ForecastKpis } from "./ForecastKpis";
import { ForecastSnapshot } from "./ForecastSnapshot";
import { ForecastRows } from "./ForecastTable";
import { ForecastEmpty, ForecastError, ForecastLoading } from "./ForecastStatus";
import type { ForecastScope } from "../forecast.types";
import { forecastPath, preferredWarehouse, priorityProducts, sameScope, scopeSearch } from "../utils/forecastDomain";
import "../stock-forecast.css";

/** Same operational dataset for ADMIN / MANAGER / EMPLOYEE. No finance requests. */
export default function DashboardForecastSection() {
    const { canAccess } = useForecastAccess();
    const warehouses = useForecastWarehouses();
    const [chosen, setChosen] = useState<ForecastScope | null>(null);
    const available = canAccess && warehouses.isSuccess ? warehouses.data : [];
    const defaultId = preferredWarehouse(available);
    const scope = chosen && available.some(row => row.id === chosen.warehouseId) ? chosen :
        defaultId === undefined ? null : { warehouseId: defaultId, horizonDays: 30 as const };
    const query = useStockForecast(scope, warehouses.isSuccess && canAccess);
    const result = canAccess && scope && !query.isError ? query.data : undefined;

    if (!canAccess) return null;
    return (
        <section className="sfa-page sfa-dashboard-section" aria-label="Predictive inventory">
            <header className="sfa-page-heading sfa-dashboard-heading">
                <div className="sfa-title-icon"><TrendingUp size={24} aria-hidden="true" /></div>
                <div><h2>Predictive inventory</h2><p>Warehouse-level stock risks and replenishment suggestions.</p></div>
                <Link className="sfa-button sfa-outline-link" to={forecastPath(scope ?? undefined)}>
                    Stock forecasts <ArrowRight size={16} aria-hidden="true" />
                </Link>
            </header>
            {warehouses.isError ? <ForecastError error={warehouses.error} onRetry={() => void warehouses.refetch()} /> :
                warehouses.isPaused && !warehouses.data ? <ForecastEmpty message="Warehouse lookup is paused while offline." /> :
                warehouses.isPending ? <ForecastLoading message="Loading active warehouses…" /> :
                !scope ? <ForecastEmpty message="No active warehouse is available." /> : (
                    <>
                        <div className="sfa-panel">
                            <ForecastControls key={scopeSearch(scope).toString()} initial={scope} warehouses={available}
                                busy={query.isFetching} onApply={next => {
                                    if (sameScope(scope, next)) void query.refetch();
                                    else setChosen(next);
                                }} />
                        </div>
                        {query.isError ? (
                            <>
                                <ForecastError error={query.error} onRetry={() => void query.refetch()} />
                                <p className="sfa-note">You can also <Link to={forecastPath(scope)}>open the forecast page</Link> and select a single product.</p>
                            </>
                        ) : query.isPaused && !result ? <ForecastEmpty message="Forecast request is paused while offline." /> :
                            query.isPending ? <ForecastLoading /> : result ? (
                                <>
                                    <ForecastSnapshot result={result} refreshing={query.isFetching} />
                                    {result.products.length === 0 ? <ForecastEmpty message="No active product stock in this warehouse." /> : (
                                        <>
                                            <ForecastKpis result={result} />
                                            <section className="sfa-panel">
                                                <header className="sfa-panel-heading">
                                                    <div><h3>Priority stock alerts</h3><p>Up to five products that need review. Suggestions never create purchase orders automatically.</p></div>
                                                    <Link className="sfa-detail-link" to={forecastPath(scope)}>View all <ArrowRight size={16} aria-hidden="true" /></Link>
                                                </header>
                                                {priorityProducts(result.products).length === 0 ?
                                                    <ForecastEmpty message="No current or predicted priority risks among these results." /> :
                                                    <ForecastRows rows={priorityProducts(result.products).slice(0, 5)} compact scope={scope} />}
                                                {result.summary.insufficientHistory > 0 && <p className="sfa-note-banner">
                                                    {result.summary.insufficientHistory} product(s) lack enough history for reliable model estimates. No-alert status is not proof of sufficient stock.
                                                </p>}
                                            </section>
                                        </>
                                    )}
                                </>
                            ) : <ForecastEmpty message="No forecast is available." />}
                    </>
                )}
        </section>
    );
}
