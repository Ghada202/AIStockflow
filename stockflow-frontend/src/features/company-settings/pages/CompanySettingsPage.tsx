import { useState } from "react";

import {
    useCompanySettings,
    useUpdateCompanySettings,
    getCommercialErrorMessage,
} from "../../../hooks/commercial";

import type {
    CompanySettingsRequest,
} from "../../../types/commercial";

import {
    CompanySettingsForm,
} from "../components/CompanySettingsForm";

import {
    CompanySettingsPreview,
} from "../components/CompanySettingsPreview";

import "../company-settings.css";

interface Props {
    canAccess: boolean;
    canEdit: boolean;
}

export default function CompanySettingsPage({
                                                canAccess,
                                                canEdit,
                                            }: Props) {
    const query =
        useCompanySettings(canAccess);

    const mutation =
        useUpdateCompanySettings();

    const [success, setSuccess] =
        useState("");

    const [formVersion, setFormVersion] =
        useState(0);

    const settings = query.data;

    const editingAllowed =
        canAccess && canEdit;

    async function handleUpdate(
        request: CompanySettingsRequest
    ) {
        if (!editingAllowed) {
            throw new Error(
                "You are not authorized to " +
                "update company settings."
            );
        }

        setSuccess("");

        await mutation.mutateAsync(request);

        setFormVersion(
            (previous) => previous + 1
        );

        setSuccess(
            "Company settings updated successfully."
        );
    }

    if (!canAccess) {
        return (
            <section className="cs-page">
                <div className="cs-panel cs-empty">
                    <h2>Access denied</h2>

                    <p>
                        Company settings are restricted
                        to administrators and managers.
                    </p>
                </div>
            </section>
        );
    }

    return (
        <section className="cs-page">
            <header className="cs-page-header">
                <div>
                    <h1>Company Settings</h1>

                    <p>
                        Manage legal, contact and
                        financial information.
                    </p>
                </div>

                <button
                    type="button"
                    disabled={
                        query.isFetching ||
                        mutation.isPending
                    }
                    onClick={() => {
                        if (
                            window.confirm(
                                "Refresh company settings? " +
                                "Unsaved changes will be lost " +
                                "if the refresh succeeds."
                            )
                        ) {
                            void query.refetch().then(
                                (result) => {
                                    if (result.isSuccess) {
                                        setFormVersion(
                                            (previous) =>
                                                previous + 1
                                        );

                                        setSuccess("");
                                    }
                                }
                            );
                        }
                    }}
                >
                    {query.isFetching
                        ? "Refreshing..."
                        : "Refresh"}
                </button>
            </header>

            {!editingAllowed && (
                <div
                    className="cs-alert cs-alert-info"
                    role="status"
                >
                    You have read-only access.
                    Only administrators can update
                    company settings.
                </div>
            )}

            {success && (
                <div
                    className="cs-alert cs-alert-success"
                    role="status"
                >
                    {success}
                </div>
            )}

            {query.isPending && (
                <div className="cs-panel cs-empty">
                    Loading company settings...
                </div>
            )}

            {query.isError && (
                <div className="cs-panel">
                    <p
                        className="cs-error"
                        role="alert"
                    >
                        {getCommercialErrorMessage(
                            query.error
                        )}
                    </p>

                    <button
                        type="button"
                        onClick={() => {
                            void query.refetch();
                        }}
                    >
                        Retry
                    </button>
                </div>
            )}

            {settings && !query.isError && (
                <div className="cs-layout">
                    <CompanySettingsForm
                        key={
                            `${settings.id}:${formVersion}`
                        }
                        settings={settings}
                        canEdit={editingAllowed}
                        onSubmit={handleUpdate}
                    />

                    <CompanySettingsPreview
                        settings={settings}
                    />
                </div>
            )}
        </section>
    );
}