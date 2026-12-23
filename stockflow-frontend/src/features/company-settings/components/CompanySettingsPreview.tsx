import type {
    CompanySettingsResponse,
} from "../../../types/commercial";

interface Props {
    settings: CompanySettingsResponse;
}

export function CompanySettingsPreview({
                                           settings,
                                       }: Props) {
    return (
        <aside className="cs-panel cs-preview">
            <header className="cs-section-header">
                <div>
                    <h2>Company preview</h2>

                    <p>
                        Saved company information
                    </p>
                </div>
            </header>

            <div className="cs-invoice-preview">
                <div className="cs-company-logo">
                    {settings.legalName
                        .trim()
                        .charAt(0)
                        .toUpperCase() || "C"}
                </div>

                <h2>
                    {settings.legalName}
                </h2>

                <p className="cs-preview-address">
                    {settings.address}
                </p>

                <div className="cs-preview-divider" />

                <dl className="cs-preview-details">
                    <dt>Tax number</dt>

                    <dd>
                        {settings.taxNumber}
                    </dd>

                    <dt>Email</dt>

                    <dd>
                        {settings.email || "—"}
                    </dd>

                    <dt>Phone</dt>

                    <dd>
                        {settings.phone || "—"}
                    </dd>

                    <dt>Currency</dt>

                    <dd>
                        {settings.currency}
                    </dd>
                </dl>

                <div className="cs-preview-divider" />

                <div className="cs-invoice-heading">
                    <strong>INVOICE</strong>

                    <span>
                        Document header preview
                    </span>
                </div>
            </div>

            <div className="cs-alert cs-alert-info">
                <strong>
                    Invoice snapshot protection
                </strong>

                <p>
                    Updating company information
                    does not modify previously
                    issued invoices.
                </p>

                <p>
                    New invoices will use the
                    updated company information.
                </p>
            </div>

            <small className="cs-muted">
                This is an illustrative preview,
                not the actual generated PDF.
            </small>
        </aside>
    );
}