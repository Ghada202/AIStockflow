import { useSearchParams } from "react-router-dom";
import { TrendingUp } from "lucide-react";
import { ForecastControls } from "../components/ForecastControls";
import { ForecastKpis } from "../components/ForecastKpis";
import { ForecastTable } from "../components/ForecastTable";
import { ForecastProductDetail } from "../components/ForecastProductDetail";
import { ForecastSnapshot } from "../components/ForecastSnapshot";
import { ForecastEmpty, ForecastError, ForecastLoading } from "../components/ForecastStatus";
import { useForecastAccess, useForecastWarehouses, useStockForecast } from "../hooks/useStockForecast";
import { preferredWarehouse, readScope, sameScope, scopeSearch } from "../utils/forecastDomain";
import type { ForecastScope } from "../forecast.types";
import "../stock-forecast.css";

export default function StockForecastPage() {
    const access = useForecastAccess();
    const [params, setParams] = useSearchParams();
    const warehouses = useForecastWarehouses();
    const available = access.canAccess && warehouses.isSuccess ? warehouses.data : [];
    const selected = readScope(params, available);
    const defaultId = preferredWarehouse(available);
    const scope = selected.scope;
    const forecast = useStockForecast(scope, access.canAccess && warehouses.isSuccess);
    const initial: ForecastScope | null = scope ?? (defaultId === undefined ? null : { warehouseId: defaultId, horizonDays: 30 });
    const result = access.canAccess && scope !== null && !forecast.isError ? forecast.data : undefined;

    function apply(next: ForecastScope) {
        if (!access.canAccess) return;
        if (sameScope(scope, next)) void forecast.refetch();
        else setParams(scopeSearch(next));
    }

    if (!access.canAccess) {
        return <section className="sfa-page"><h1>Stock forecasts</h1><ForecastEmpty message="Forecast access is not available for this account." /></section>;
    }

    return (
        <div className="sfa-page">
            <header className="sfa-page-heading">
                <div className="sfa-title-icon"><TrendingUp size={26} aria-hidden="true" /></div>
                <div><h1>Stock forecasts</h1><p>Predict stock shortages and plan replenishment from confirmed sales history.</p></div>
            </header>
            {warehouses.isError ? <ForecastError error={warehouses.error} onRetry={() => void warehouses.refetch()} /> :
                warehouses.isPaused && !warehouses.data ? <ForecastEmpty message="Warehouse lookup is paused while offline." /> :
                warehouses.isPending ? <ForecastLoading message="Loading active warehouses…" /> :
                !initial ? <ForecastEmpty message="There are no active warehouses to analyze." /> : (
                    <>
                        <section className="sfa-panel">
                            <ForecastControls key={scopeSearch(initial).toString()} initial={initial} warehouses={available}
                                allowProduct busy={scope !== null && forecast.isFetching} onApply={apply} />
                            {selected.error && <p className="sfa-note-banner" role="alert">{selected.error} Choose valid filters and run the forecast.</p>}
                        </section>
                        {scope !== null && (
                            forecast.isError ? <ForecastError error={forecast.error} onRetry={() => void forecast.refetch()} /> :
                            forecast.isPaused && !result ? <ForecastEmpty message="Forecast request is paused while offline. Reconnect and retry." /> :
                            forecast.isPending ? <ForecastLoading /> :
                            result ? (
                                <>
                                    <ForecastSnapshot result={result} refreshing={forecast.isFetching} />
                                    {scope.productId !== undefined ? (
                                        result.products[0] ? <ForecastProductDetail row={result.products[0]} scope={scope} /> :
                                            <ForecastEmpty message="Product stock was not found." />
                                    ) : result.products.length === 0 ?
                                        <ForecastEmpty message="This warehouse has no active product stock to analyze." /> : (
                                            <>
                                                <ForecastKpis result={result} />
                                                {result.summary.insufficientHistory > 0 && <div className="sfa-note-banner">
                                                    {result.summary.insufficientHistory} product(s) have insufficient history for a predictive model.
                                                    They may still appear in current stock alerts.
                                                </div>}
                                                <ForecastTable key={scopeSearch(scope).toString()} rows={result.products} scope={scope} />
                                            </>
                                        )}
                                </>
                            ) : <ForecastEmpty message="No forecast is available." />
                        )}
                    </>
                )}
        </div>
    );
}
