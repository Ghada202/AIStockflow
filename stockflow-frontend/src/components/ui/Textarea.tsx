import {
    forwardRef,
    useId,
    type TextareaHTMLAttributes,
} from "react";

import { cn } from "../../lib/utils";

export interface TextareaProps
    extends TextareaHTMLAttributes<HTMLTextAreaElement> {
    label?: string;
    error?: string;
    helperText?: string;
}

const Textarea = forwardRef<
    HTMLTextAreaElement,
    TextareaProps
>(
    (
        {
            label,
            error,
            helperText,
            className,
            id,
            required,
            rows = 4,
            ...props
        },
        ref
    ) => {
        const generatedId = useId();
        const textareaId = id ?? generatedId;

        return (
            <div className="sf-field">
                {label && (
                    <label
                        htmlFor={textareaId}
                        className="sf-label"
                    >
                        {label}
                        {required && (
                            <span className="sf-required"> *</span>
                        )}
                    </label>
                )}

                <textarea
                    {...props}
                    ref={ref}
                    id={textareaId}
                    rows={rows}
                    required={required}
                    aria-invalid={Boolean(error)}
                    aria-describedby={
                        error || helperText
                            ? `${textareaId}-message`
                            : undefined
                    }
                    className={cn(
                        "sf-textarea",
                        error && "sf-control--error",
                        className
                    )}
                />

                {(error || helperText) && (
                    <span
                        id={`${textareaId}-message`}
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

Textarea.displayName = "Textarea";

export default Textarea;