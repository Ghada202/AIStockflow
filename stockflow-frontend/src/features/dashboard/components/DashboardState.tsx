import {
    AlertCircle,
    LoaderCircle,
    PackageOpen,
    RefreshCw,
} from "lucide-react";

interface DashboardStateProps {
    loading?: boolean;
    error?: boolean;
    message?: string;
    onRetry?: () => void;
}

export default function DashboardState({
                                           loading = false,
                                           error = false,
                                           message,
                                           onRetry,
                                       }: DashboardStateProps) {
    const Icon = loading
        ? LoaderCircle
        : error
            ? AlertCircle
            : PackageOpen;

    return (
        <div
            className="dv5-state"
            role={error ? "alert" : "status"}
        >
            <Icon
                size={38}
                className={loading ? "dv5-spin" : ""}
            />

            <h3>
                {loading
                    ? "Loading dashboard"
                    : error
                        ? "Unable to load dashboard"
                        : "No data available"}
            </h3>

            <p>
                {message ??
                    (loading
                        ? "Retrieving inventory statistics..."
                        : error
                            ? "Please check your connection."
                            : "No inventory data was returned.")}
            </p>

            {error && onRetry && (
                <button
                    type="button"
                    className="dv5-refresh"
                    onClick={onRetry}
                >
                    <RefreshCw size={17} />
                    Try again
                </button>
            )}
        </div>
    );
}