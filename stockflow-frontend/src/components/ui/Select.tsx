import {
    forwardRef,
    useId,
    type SelectHTMLAttributes,
} from "react";

import { ChevronDown } from "lucide-react";
import { cn } from "../../lib/utils";

export interface SelectOption {
    value: string | number;
    label: string;
    disabled?: boolean;
}

export interface SelectProps
    extends SelectHTMLAttributes<HTMLSelectElement> {
    label?: string;
    error?: string;
    helperText?: string;
    placeholder?: string;
    options: SelectOption[];
}

const Select = forwardRef<HTMLSelectElement, SelectProps>(
    (
        {
            label,
            error,
            helperText,
            placeholder,
            options,
            className,
            id,
            required,
            ...props
        },
        ref
    ) => {
        const generatedId = useId();
        const selectId = id ?? generatedId;

        return (
            <div className="sf-field">
                {label && (
                    <label
                        htmlFor={selectId}
                        className="sf-label"
                    >
                        {label}
                        {required && (
                            <span className="sf-required"> *</span>
                        )}
                    </label>
                )}

                <div className="sf-select-wrapper">
                    <select
                        {...props}
                        ref={ref}
                        id={selectId}
                        required={required}
                        aria-invalid={Boolean(error)}
                        aria-describedby={
                            error || helperText
                                ? `${selectId}-message`
                                : undefined
                        }
                        className={cn(
                            "sf-select",
                            error && "sf-control--error",
                            className
                        )}
                    >
                        {placeholder && (
                            <option value="" disabled>
                                {placeholder}
                            </option>
                        )}

                        {options.map((option) => (
                            <option
                                key={option.value}
                                value={option.value}
                                disabled={option.disabled}
                            >
                                {option.label}
                            </option>
                        ))}
                    </select>

                    <ChevronDown
                        size={17}
                        className="sf-select-arrow"
                        aria-hidden="true"
                    />
                </div>

                {(error || helperText) && (
                    <span
                        id={`${selectId}-message`}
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

Select.displayName = "Select";

export default Select;