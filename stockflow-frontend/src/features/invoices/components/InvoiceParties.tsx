import type {
    InvoiceResponse,
} from "../../../types/commercial";

import {
    parseCustomerSnapshot,
    parseCompanySnapshot,
} from "../utils/invoiceUtils";

interface Props {
    invoice: InvoiceResponse;
}

export function InvoiceParties({
                                   invoice,
                               }: Props) {
    const customer = parseCustomerSnapshot(
        invoice.customerSnapshot
    );

    const company = parseCompanySnapshot(
        invoice.companySnapshot
    );

    return (
        <section className="inv-parties">
            <article className="inv-party">
                <h3>Issued by</h3>

                {company ? (
                    <>
                        <strong>
                            {company.legalName}
                        </strong>

                        <p>
                            Tax number:{" "}
                            {company.taxNumber}
                        </p>

                        <p>
                            {company.address}
                        </p>

                        {company.email && (
                            <p>
                                Email: {company.email}
                            </p>
                        )}

                        {company.phone && (
                            <p>
                                Phone: {company.phone}
                            </p>
                        )}

                        <p>
                            Currency: {company.currency}
                        </p>
                    </>
                ) : (
                    <p
                        className="inv-error"
                        role="alert"
                    >
                        Company snapshot unavailable
                        or unsupported.
                    </p>
                )}
            </article>

            <article className="inv-party">
                <h3>Bill to</h3>

                {customer ? (
                    <>
                        <strong>
                            {customer.name}
                        </strong>

                        <p>
                            Customer code:{" "}
                            {customer.code}
                        </p>

                        <p>
                            Tax number:{" "}
                            {customer.taxNumber || "—"}
                        </p>

                        <p>
                            Address:{" "}
                            {customer.address || "—"}
                        </p>
                    </>
                ) : (
                    <p
                        className="inv-error"
                        role="alert"
                    >
                        Customer snapshot unavailable
                        or unsupported.
                    </p>
                )}
            </article>

            <p className="inv-snapshot-note">
                Historical billing information
                recorded at invoice issuance.
            </p>
        </section>
    );
}