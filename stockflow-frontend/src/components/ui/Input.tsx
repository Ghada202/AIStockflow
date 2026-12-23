import {
    forwardRef,
    useId,
    type InputHTMLAttributes,
    type ReactNode,
} from "react";

import { cn } from "../../lib/utils";

export interface InputProps
    extends InputHTMLAttributes<HTMLInputElement> {
    label?: string;
    error?: string;
    helperText?: string;
    leftIcon?: ReactNode;
    rightIcon?: ReactNode;
}

const Input = forwardRef<HTMLInputElement, InputProps>(
    (
        {
            label,
            error,
            helperText,
            leftIcon,
            rightIcon,
            className,
            id,
            required,
            ...props
        },
        ref
    ) => {
        const generatedId = useId();
        const inputId = id ?? generatedId;

        return (
            <div className="sf-field">
                {label && (
                    <label
                        htmlFor={inputId}
                        className="sf-label"
                    >
                        {label}
                        {required && (
                            <span className="sf-required"> *</span>
                        )}
                    </label>
                )}

                <div
                    className={cn(
                        "sf-input-wrapper",
                        error && "sf-input-wrapper--error"
                    )}
                >
                    {leftIcon && (
                        <span className="sf-input-icon">
                            {leftIcon}
                        </span>
                    )}

                    <input
                        {...props}
                        ref={ref}
                        id={inputId}
                        required={required}
                        aria-invalid={Boolean(error)}
                        aria-describedby={
                            error || helperText
                                ? `${inputId}-message`
                                : undefined
                        }
                        className={cn("sf-input", className)}
                    />

                    {rightIcon && (
                        <span className="sf-input-icon">
                            {rightIcon}
                        </span>
                    )}
                </div>

                {(error || helperText) && (
                    <span
                        id={`${inputId}-message`}
                        className={
                            error
                                ? "sf-field-error"
                                : "sf-field-helper"
                        }
                    >
                        {error || helperText}
                    </span>
                )}
            </div>
        );
    }
);

Input.displayName = "Input";

export default Input;