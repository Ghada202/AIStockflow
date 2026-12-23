import { Component, lazy, Suspense, type ReactNode } from "react";
import { Link } from "react-router-dom";

const DashboardForecastSection = lazy(() => import("./DashboardForecastSection"));

/** Isolate a failure in the optional AI panel from the existing V5/V6 dashboard. */
class ForecastPanelBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
    state = { failed: false };
    static getDerivedStateFromError() { return { failed: true }; }
    render() {
        if (this.state.failed) {
            return <section role="alert" style={{ marginTop: "1rem" }}>
                <h2>Predictive inventory unavailable</h2>
                <p>The existing dashboard is still available. <Link to="/stock-forecasts">Open stock forecasts</Link> to try again.</p>
            </section>;
        }
        return this.props.children;
    }
}

export default function DashboardWithForecast({ children }: { children: ReactNode }) {
    return (
        <>
            {children}
            <ForecastPanelBoundary>
                <Suspense fallback={<p role="status" style={{ marginTop: "1rem" }}>Loading predictive inventory…</p>}>
                    <DashboardForecastSection />
                </Suspense>
            </ForecastPanelBoundary>
        </>
    );
}
