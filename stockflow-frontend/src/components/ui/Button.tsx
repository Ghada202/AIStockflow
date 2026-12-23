import {
    forwardRef,
    type ButtonHTMLAttributes,
    type ReactNode,
} from "react";

import { LoaderCircle } from "lucide-react";
import { cn } from "../../lib/utils";

export type ButtonVariant =
    | "primary"
    | "secondary"
    | "danger"
    | "outline"
    | "ghost";

export type ButtonSize =
    | "sm"
    | "md"
    | "lg";

export interface ButtonProps
    extends ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: ButtonVariant;
    size?: ButtonSize;
    loading?: boolean;
    leftIcon?: ReactNode;
    rightIcon?: ReactNode;
    fullWidth?: boolean;
}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
    (
        {
            variant = "primary",
            size = "md",
            loading = false,
            disabled = false,
            leftIcon,
            rightIcon,
            fullWidth = false,
            className,
            children,
            type = "button",
            ...props
        },
        ref
    ) => {
        return (
            <button
                {...props}
                ref={ref}
                type={type}
                disabled={disabled || loading}
                aria-busy={loading}
                className={cn(
                    "sf-button",
                    `sf-button--${variant}`,
                    `sf-button--${size}`,
                    fullWidth && "sf-button--full",
                    className
                )}
            >
                {loading ? (
                    <LoaderCircle
                        size={18}
                        className="sf-spin"
                        aria-hidden="true"
                    />
                ) : (
                    leftIcon
                )}

                {children}

                {!loading && rightIcon}
            </button>
        );
    }
);

Button.displayName = "Button";

export default Button;