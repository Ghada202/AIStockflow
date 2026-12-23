import type { ForecastRisk } from "../forecast.types";
import { RISK_LABELS } from "../utils/forecastDomain";

export function ForecastRiskBadge({ risk }: { risk: ForecastRisk }) {
    return <span className={`sfa-risk sfa-risk-${risk.toLowerCase()}`}>{RISK_LABELS[risk]}</span>;
}
