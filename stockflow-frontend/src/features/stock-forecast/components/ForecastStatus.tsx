import { AlertTriangle, RefreshCw } from "lucide-react";
import { forecastErrorMessage } from "../utils/forecastErrors";

export function ForecastLoading({ message = "Calculating stock forecasts…" }: { message?: string }) {
    return <div className="sfa-status" role="status"><span className="sfa-spinner" aria-hidden="true" />{message}</div>;
}

export function ForecastError({ error, onRetry }: { error: unknown; onRetry: () => void }) {
    return (
        <div className="sfa-status sfa-error" role="alert">
            <AlertTriangle size={20} aria-hidden="true" />
            <div><strong>Forecast unavailable</strong><p>{forecastErrorMessage(error)}</p></div>
            <button className="sfa-button" type="button" onClick={onRetry}>
                <RefreshCw size={16} aria-hidden="true" /> Retry
            </button>
        </div>
    );
}

export function ForecastEmpty({ message }: { message: string }) {
    return <div className="sfa-status sfa-empty" role="status">{message}</div>;
}
