import { LoaderCircle } from "lucide-react";
import { cn } from "../../lib/utils";

export interface LoadingSpinnerProps {
    size?: "sm" | "md" | "lg";
    message?: string;
    fullPage?: boolean;
    className?: string;
}

const SIZES = {
    sm: 18,
    md: 30,
    lg: 44,
};

export default function LoadingSpinner({
                                           size = "md",
                                           message = "Loading...",
                                           fullPage = false,
                                           className,
                                       }: LoadingSpinnerProps) {
    return (
        <div
            role="status"
            aria-live="polite"
            className={cn(
                "sf-loading",
                fullPage && "sf-loading--full",
                className
            )}
        >
            <LoaderCircle
                size={SIZES[size]}
                className="sf-spin sf-loading-icon"
                aria-hidden="true"
            />

            <span className="sf-loading-message">
                {message}
            </span>
        </div>
    );
}