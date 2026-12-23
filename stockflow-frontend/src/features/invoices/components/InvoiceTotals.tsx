import type {
    InvoiceResponse,
} from "../../../types/commercial";

import {
    formatInvoiceMoney,
    getPaymentProgress,
} from "../utils/invoiceUtils";

import {
    InvoiceStatusBadge,
} from "./InvoiceStatusBadge";

interface Props {
    invoice: InvoiceResponse;
}

export function InvoiceTotals({
                                  invoice,
                              }: Props) {
    const progress = getPaymentProgress(
        invoice.totalTtc,
        invoice.paidAmount
    );

    return (
        <section className="inv-totals-grid">
            <article className="inv-totals">
                <h3>Invoice totals</h3>

                <div className="inv-total-row">
                    <span>Total HT</span>

                    <strong>
                        {formatInvoiceMoney(
                            invoice.totalHt
                        )}
                    </strong>
                </div>

                <div className="inv-total-row">
                    <span>Total VAT</span>

                    <strong>
                        {formatInvoiceMoney(
                            invoice.totalTax
                        )}
                    </strong>
                </div>

                <div
                    className={
                        "inv-total-row inv-grand-total"
                    }
                >
                    <span>Total TTC</span>

                    <strong>
                        {formatInvoiceMoney(
                            invoice.totalTtc
                        )}
                    </strong>
                </div>
            </article>

            <article className="inv-totals">
                <h3>Payment summary</h3>

                <InvoiceStatusBadge
                    status={invoice.paymentStatus}
                />

                <div className="inv-total-row">
                    <span>Paid amount</span>

                    <strong className="inv-success">
                        {formatInvoiceMoney(
                            invoice.paidAmount
                        )}
                    </strong>
                </div>

                <div className="inv-total-row">
                    <span>Remaining amount</span>

                    <strong
                        className={
                            invoice.remainingAmount > 0
                                ? "inv-error"
                                : "inv-success"
                        }
                    >
                        {formatInvoiceMoney(
                            invoice.remainingAmount
                        )}
                    </strong>
                </div>

                <progress
                    className="inv-progress"
                    max={100}
                    value={progress}
                    aria-label="Invoice payment progress"
                />

                <small className="inv-muted">
                    {progress.toFixed(1)}% paid
                </small>
            </article>
        </section>
    );
}