import {
    useState,
    useId,
    useRef,
    useEffect,
} from "react";

import type {
    FormEvent,
} from "react";

import type {
    CustomerRequest,
    CustomerResponse,
} from "../../../types/commercial";

import {
    EMPTY_CUSTOMER,
    normalizeCustomer,
    validateCustomer,
} from "../utils/customerValidation";

import type {
    CustomerFormErrors,
} from "../utils/customerValidation";

import {
    getCommercialErrorMessage,
    getCommercialFieldErrors,
} from "../../../hooks/commercial";

interface CustomerFormProps {
    customer?: CustomerResponse | null;

    onSubmit: (
        request: CustomerRequest
    ) => Promise<void>;

    onClose: () => void;
}

export function CustomerForm({
                                 customer,
                                 onSubmit,
                                 onClose,
                             }: CustomerFormProps) {
    const titleId = useId();

    const dialogRef =
        useRef<HTMLDialogElement>(null);

    const [form, setForm] =
        useState<CustomerRequest>(() =>
            customer
                ? {
                    code: customer.code,
                    name: customer.name,
                    taxNumber: customer.taxNumber ?? "",
                    email: customer.email ?? "",
                    phone: customer.phone ?? "",
                    address: customer.address ?? "",
                }
                : { ...EMPTY_CUSTOMER }
        );

    const [errors, setErrors] =
        useState<CustomerFormErrors>({});

    const [serverError, setServerError] =
        useState("");

    const [submitting, setSubmitting] =
        useState(false);

    useEffect(() => {
        const dialog = dialogRef.current;

        dialog?.showModal();

        return () => {
            dialog?.close();
        };
    }, []);

    function updateField(
        field: keyof CustomerRequest,
        value: string
    ) {
        setForm((previous) => ({
            ...previous,
            [field]: value,
        }));

        setErrors((previous) => ({
            ...previous,
            [field]: undefined,
        }));

        setServerError("");
    }

    async function handleSubmit(
        event: FormEvent<HTMLFormElement>
    ) {
        event.preventDefault();

        if (submitting) {
            return;
        }

        const request = normalizeCustomer(form);

        const validationErrors =
            validateCustomer(request);

        setErrors(validationErrors);

        if (Object.keys(validationErrors).length > 0) {
            return;
        }

        setSubmitting(true);
        setServerError("");

        try {
            await onSubmit(request);
        } catch (error) {
            setServerError(
                getCommercialErrorMessage(error)
            );

            setErrors(
                getCommercialFieldErrors(error)
            );
        } finally {
            setSubmitting(false);
        }
    }

    const fields: {
        name: keyof CustomerRequest;
        label: string;
        type: string;
        required?: boolean;
        placeholder: string;
    }[] = [
        {
            name: "code",
            label: "Customer code",
            type: "text",
            required: true,
            placeholder: "CUS-001",
        },
        {
            name: "name",
            label: "Customer name",
            type: "text",
            required: true,
            placeholder: "Company or customer name",
        },
        {
            name: "taxNumber",
            label: "Tax number",
            type: "text",
            placeholder: "Tax identification number",
        },
        {
            name: "email",
            label: "Email",
            type: "email",
            placeholder: "customer@example.com",
        },
        {
            name: "phone",
            label: "Phone",
            type: "tel",
            placeholder: "+216 XX XXX XXX",
        },
    ];

    return (
        <dialog
            ref={dialogRef}
            className="customer-modal"
            aria-labelledby={titleId}
            onCancel={(event) => {
                event.preventDefault();

                if (!submitting) {
                    onClose();
                }
            }}
        >
            <div className="customer-modal-header">
                <div>
                    <h2 id={titleId}>
                        {customer
                            ? "Edit customer"
                            : "Add customer"}
                    </h2>

                    <p>
                        Enter the customer information.
                    </p>
                </div>

                <button
                    type="button"
                    className="customer-close"
                    aria-label="Close customer form"
                    disabled={submitting}
                    onClick={onClose}
                >
                    ×
                </button>
            </div>

            <form
                onSubmit={handleSubmit}
                noValidate
            >
                {serverError && (
                    <div
                        className="customer-alert customer-alert-error"
                        role="alert"
                    >
                        {serverError}
                    </div>
                )}

                <div className="customer-form-grid">
                    {fields.map((field) => {
                        const inputId =
                            `${titleId}-${field.name}`;

                        return (
                            <div
                                className="customer-field"
                                key={field.name}
                            >
                                <label htmlFor={inputId}>
                                    {field.label}

                                    {field.required && (
                                        <span className="customer-required">
                      {" "}*
                    </span>
                                    )}
                                </label>

                                <input
                                    id={inputId}
                                    type={field.type}
                                    className={`customer-input ${
                                        errors[field.name]
                                            ? "customer-input-invalid"
                                            : ""
                                    }`}
                                    value={form[field.name] ?? ""}
                                    placeholder={field.placeholder}
                                    required={field.required}
                                    disabled={submitting}
                                    aria-invalid={
                                        Boolean(errors[field.name])
                                    }
                                    aria-describedby={
                                        errors[field.name]
                                            ? `${inputId}-error`
                                            : undefined
                                    }
                                    onChange={(event) =>
                                        updateField(
                                            field.name,
                                            event.target.value
                                        )
                                    }
                                />

                                {errors[field.name] && (
                                    <small
                                        id={`${inputId}-error`}
                                        className="customer-field-error"
                                    >
                                        {errors[field.name]}
                                    </small>
                                )}
                            </div>
                        );
                    })}

                    <div className="customer-field customer-field-full">
                        <label htmlFor={`${titleId}-address`}>
                            Address
                        </label>

                        <textarea
                            id={`${titleId}-address`}
                            className="customer-input"
                            rows={3}
                            value={form.address ?? ""}
                            placeholder="Customer address"
                            disabled={submitting}
                            aria-invalid={Boolean(errors.address)}
                            onChange={(event) =>
                                updateField(
                                    "address",
                                    event.target.value
                                )
                            }
                        />

                        {errors.address && (
                            <small className="customer-field-error">
                                {errors.address}
                            </small>
                        )}
                    </div>
                </div>

                <div className="customer-modal-footer">
                    <button
                        type="button"
                        className="customer-button customer-button-secondary"
                        disabled={submitting}
                        onClick={onClose}
                    >
                        Cancel
                    </button>

                    <button
                        type="submit"
                        className="customer-button customer-button-primary"
                        disabled={submitting}
                    >
                        {submitting
                            ? "Saving..."
                            : customer
                                ? "Save changes"
                                : "Create customer"}
                    </button>
                </div>
            </form>
        </dialog>
    );
}