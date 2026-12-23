import type { StockForecastResponse } from "../forecast.types";
import { formatDate, formatSnapshot } from "../utils/forecastDomain";

export function ForecastSnapshot({ result, refreshing }: { result: StockForecastResponse; refreshing: boolean }) {
    return (
        <div className="sfa-snapshot">
            <span><strong>{result.warehouseName}</strong> · {result.horizonDays}-day horizon · {result.summary.totalProducts} product(s)</span>
            <span>Stock snapshot {formatSnapshot(result.snapshotAt)} · as of {formatDate(result.asOfDate)}</span>
            {result.modelVersion && <span>Model {result.modelVersion}</span>}
            {refreshing && <span role="status">Refreshing — showing the previous snapshot</span>}
        </div>
    );
}
