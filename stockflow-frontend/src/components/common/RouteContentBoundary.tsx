import { Component, Fragment, Suspense, type ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";

export function PageLoading({ message = "Loading page…" }: { message?: string }) {
    return (
        <div className="sf15-loading" role="status" aria-live="polite">
            <span className="sf15-spinner" aria-hidden="true" />
            <span>{message}</span>
        </div>
    );
}

interface BoundaryProps {
    children: ReactNode;
    resetKey: string;
}

interface BoundaryState {
    failed: boolean;
    attempt: number;
}

/**
 * Recover render/lazy-import failures without exposing exception details.
 * The boundary deliberately never retries a business mutation.
 */
class RouteErrorBoundary extends Component<BoundaryProps, BoundaryState> {
    state: BoundaryState = { failed: false, attempt: 0 };

    static getDerivedStateFromError(): Partial<BoundaryState> {
        return { failed: true };
    }

    componentDidUpdate(previous: BoundaryProps) {
        if (this.state.failed && previous.resetKey !== this.props.resetKey) {
            this.setState(state => ({ failed: false, attempt: state.attempt + 1 }));
        }
    }

    private retryRender = () => {
        this.setState(state => ({ failed: false, attempt: state.attempt + 1 }));
    };

    render() {
        if (this.state.failed) {
            return (
                <section className="sf15-error" role="alert">
                    <h2>This page could not be displayed</h2>
                    <p>
                        Try reopening the page. If a sale, receipt or payment was being saved,
                        verify its status before repeating the operation.
                    </p>
                    <div className="sf15-error-actions">
                        <button type="button" onClick={this.retryRender}>Try again</button>
                        <button type="button" onClick={() => window.location.reload()}>Reload app</button>
                        <Link to="/dashboard">Back to dashboard</Link>
                    </div>
                </section>
            );
        }

        return (
            <Fragment key={this.state.attempt}>
                <Suspense fallback={<PageLoading />}>
                    {this.props.children}
                </Suspense>
            </Fragment>
        );
    }
}

/** The successful content is NOT keyed by URL; filters and dialogs can survive
 * detail-route navigation. Only a failed boundary resets on navigation. */
export default function RouteContentBoundary({ children }: { children: ReactNode }) {
    const location = useLocation();
    return (
        <RouteErrorBoundary resetKey={`${location.pathname}${location.search}`}>
            {children}
        </RouteErrorBoundary>
    );
}
