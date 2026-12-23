import { useRef, useState } from "react";

import type {
    CompanySettingsRequest,
    CompanySettingsResponse,
} from "../../../types/commercial";

import {
    getCommercialErrorMessage,
    getCommercialFieldErrors,
} from "../../../hooks/commercial";

import {
    toCompanySettingsRequest,
    normalizeCompanySettings,
    validateCompanySettings,
    hasCompanySettingsChanges,
} from "../utils/companySettingsValidation";

interface Props {
    settings: CompanySettingsResponse;
    canEdit: boolean;

    onSubmit: (
        request: CompanySettingsRequest
    ) => Promise<void>;
}

type EditableField = Exclude<
    keyof CompanySettingsRequest,
    "currency"
>;

export function CompanySettingsForm({
                                        settings,
                                        canEdit,
                                        onSubmit,
                                    }: Props) {
    const original =
        toCompanySettingsRequest(settings);

    const [form, setForm] =
        useState<CompanySettingsRequest>(
            () => toCompanySettingsRequest(settings)
        );

    const [errors, setErrors] =
        useState<Record<string, string>>({});

    const [error, setError] =
        useState("");

    const [saving, setSaving] =
        useState(false);

    const lock = useRef(false);

    const changed =
        hasCompanySettingsChanges(
            original,
            form
        );

    const disabled = !canEdit || saving;

    function updateField(
        field: EditableField,
        value: string
    ) {
        setForm((previous) => ({
            ...previous,
            [field]: value,
        }));

        setErrors((previous) => {
            const next = { ...previous };

            delete next[field];

            return next;
        });

        setError("");
    }

    function resetForm() {
        if (saving) {
            return;
        }

        setForm(
            toCompanySettingsRequest(settings)
        );

        setErrors({});
        setError("");
    }

    async function handleSubmit() {
        if (
            !canEdit ||
            lock.current ||
            !changed
        ) {
            return;
        }

        setError("");

        const request =
            normalizeCompanySettings(form);

        const validation =
            validateCompanySettings(request);

        setErrors(validation);

        if (
            Object.keys(validation).length > 0
        ) {
            return;
        }

        if (
            !window.confirm(
                "Save company settings? " +
                "The updated information will be " +
                "used for future invoices."
            )
        ) {
            return;
        }

        lock.current = true;
        setSaving(true);

        try {
            await onSubmit(request);

            setErrors({});

        } catch (error) {
            setError(
                getCommercialErrorMessage(error)
            );

            setErrors(
                getCommercialFieldErrors(error)
            );

        } finally {
            lock.current = false;
            setSaving(false);
        }
    }

    return (
        <form
            className="cs-form cs-panel"
            noValidate
            onSubmit={(event) => {
                event.preventDefault();
                void handleSubmit();
            }}
        >
            <header className="cs-section-header">
                <div>
                    <h2>Company information</h2>

                    <p>
                        Legal and contact information
                        used on commercial documents.
                    </p>
                </div>

                {!canEdit && (
                    <span className="cs-readonly">
                        Read only
                    </span>
                )}
            </header>

            {error && (
                <div
                    className="cs-alert cs-alert-error"
                    role="alert"
                >
                    {error}
                </div>
            )}

            <section className="cs-section">
                <h3>Legal information</h3>

                <label className="cs-field">
                    <span>
                        Company legal name *
                    </span>

                    <input
                        type="text"
                        value={form.legalName}
                        disabled={disabled}
                        required
                        aria-invalid={
                            Boolean(errors.legalName)
                        }
                        onChange={(event) =>
                            updateField(
                                "legalName",
                                event.target.value
                            )
                        }
                    />

                    {errors.legalName && (
                        <small className="cs-error">
                            {errors.legalName}
                        </small>
                    )}
                </label>

                <label className="cs-field">
                    <span>Tax number *</span>

                    <input
                        type="text"
                        value={form.taxNumber}
                        disabled={disabled}
                        required
                        aria-invalid={
                            Boolean(errors.taxNumber)
                        }
                        onChange={(event) =>
                            updateField(
                                "taxNumber",
                                event.target.value
                            )
                        }
                    />

                    {errors.taxNumber && (
                        <small className="cs-error">
                            {errors.taxNumber}
                        </small>
                    )}
                </label>

                <label className="cs-field">
                    <span>
                        Registered address *
                    </span>

                    <textarea
                        rows={4}
                        value={form.address}
                        disabled={disabled}
                        required
                        aria-invalid={
                            Boolean(errors.address)
                        }
                        onChange={(event) =>
                            updateField(
                                "address",
                                event.target.value
                            )
                        }
                    />

                    {errors.address && (
                        <small className="cs-error">
                            {errors.address}
                        </small>
                    )}
                </label>
            </section>

            <section className="cs-section">
                <h3>Contact information</h3>

                <div className="cs-form-grid">
                    <label className="cs-field">
                        <span>Email address</span>

                        <input
                            type="email"
                            value={form.email ?? ""}
                            disabled={disabled}
                            aria-invalid={
                                Boolean(errors.email)
                            }
                            onChange={(event) =>
                                updateField(
                                    "email",
                                    event.target.value
                                )
                            }
                        />

                        {errors.email && (
                            <small className="cs-error">
                                {errors.email}
                            </small>
                        )}
                    </label>

                    <label className="cs-field">
                        <span>Phone number</span>

                        <input
                            type="tel"
                            value={form.phone ?? ""}
                            disabled={disabled}
                            aria-invalid={
                                Boolean(errors.phone)
                            }
                            onChange={(event) =>
                                updateField(
                                    "phone",
                                    event.target.value
                                )
                            }
                        />

                        {errors.phone && (
                            <small className="cs-error">
                                {errors.phone}
                            </small>
                        )}
                    </label>
                </div>
            </section>

            <section className="cs-section">
                <h3>Financial configuration</h3>

                <label className="cs-field">
                    <span>Company currency</span>

                    <input
                        type="text"
                        value="Tunisian Dinar (TND)"
                        readOnly
                        className="cs-locked-input"
                    />

                    <small className="cs-muted">
                        StockFlow uses TND with
                        three decimal places.
                        Currency cannot be changed.
                    </small>

                    {errors.currency && (
                        <small className="cs-error">
                            {errors.currency}
                        </small>
                    )}
                </label>
            </section>

            {canEdit && (
                <footer className="cs-footer">
                    <span className="cs-muted">
                        {changed
                            ? "Unsaved changes"
                            : "No unsaved changes"}
                    </span>

                    <div className="cs-actions">
                        <button
                            type="button"
                            disabled={
                                saving || !changed
                            }
                            onClick={resetForm}
                        >
                            Reset
                        </button>

                        <button
                            type="submit"
                            className="cs-primary"
                            disabled={
                                saving || !changed
                            }
                        >
                            {saving
                                ? "Saving..."
                                : "Save company settings"}
                        </button>
                    </div>
                </footer>
            )}
        </form>
    );
}