import {
    AlertCircle,
    RefreshCw,
} from "lucide-react";

import { cn } from "../../lib/utils";
import Button from "./Button";

export interface ErrorStateProps {
    title?: string;
    message?: string;
    onRetry?: () => void;
    retrying?: boolean;
    className?: string;
}

export default function ErrorState({
                                       title = "Something went wrong",
                                       message = "Unable to retrieve data. Please try again.",
                                       onRetry,
                                       retrying = false,
                                       className,
                                   }: ErrorStateProps) {
    return (
        <div
            role="alert"
            className={cn(
                "sf-error-state",
                className
            )}
        >
            <div className="sf-error-icon">
                <AlertCircle
                    size={36}
                    aria-hidden="true"
                />
            </div>

            <h3 className="sf-state-title">
                {title}
            </h3>

            <p className="sf-state-description">
                {message}
            </p>

            {onRetry && (
                <Button
                    variant="outline"
                    loading={retrying}
                    leftIcon={<RefreshCw size={16} />}
                    onClick={onRetry}
                >
                    Try again
                </Button>
            )}
        </div>
    );
}