import type {
    InvoiceResponse,
} from "../../../types/commercial";

import {
    InvoiceStatusBadge,
} from "./InvoiceStatusBadge";

import {
    InvoicePdfButton,
} from "./InvoicePdfButton";

import {
    formatInvoiceMoney,
    formatInvoiceDate,
    parseCustomerSnapshot,
} from "../utils/invoiceUtils";

interface Props {
    invoices: InvoiceResponse[];
    busy?: boolean;

    onView: (id: number) => void;
    onPayment?: (id: number) => void;
}

export function InvoiceTable({
                                 invoices,
                                 busy = false,
                                 onView,
                                 onPayment,
                             }: Props) {
    if (invoices.length === 0) {
        return (
            <div className="inv-empty">
                No invoices found.
            </div>
        );
    }

    return (
        <div className="inv-table-wrapper">
            <table className="inv-table">
                <thead>
                <tr>
                    <th>Invoice number</th>
                    <th>Customer</th>
                    <th>Issued at</th>
                    <th>Total TTC</th>
                    <th>Paid</th>
                    <th>Remaining</th>
                    <th>Status</th>
                    <th>Actions</th>
                </tr>
                </thead>

                <tbody>
                {invoices.map((invoice) => {
                    const customer =
                        parseCustomerSnapshot(
                            invoice.customerSnapshot
                        );

                    return (
                        <tr key={invoice.id}>
                            <td>
                                <strong>
                                    {invoice.invoiceNumber}
                                </strong>

                                <small>
                                    Sale #{invoice.salesOrderId}
                                </small>
                            </td>

                            <td>
                                {customer?.name ??
                                    "Unavailable"}
                            </td>

                            <td>
                                {formatInvoiceDate(
                                    invoice.issuedAt
                                )}
                            </td>

                            <td>
                                {formatInvoiceMoney(
                                    invoice.totalTtc
                                )}
                            </td>

                            <td className="inv-success">
                                {formatInvoiceMoney(
                                    invoice.paidAmount
                                )}
                            </td>

                            <td>
                                {formatInvoiceMoney(
                                    invoice.remainingAmount
                                )}
                            </td>

                            <td>
                                <InvoiceStatusBadge
                                    status={
                                        invoice.paymentStatus
                                    }
                                />
                            </td>

                            <td>
                                <div className="inv-actions">
                                    <button
                                        type="button"
                                        disabled={busy}
                                        onClick={() =>
                                            onView(invoice.id)
                                        }
                                    >
                                        View
                                    </button>

                                    <InvoicePdfButton
                                        invoiceId={invoice.id}
                                        disabled={busy}
                                        compact
                                    />

                                    {onPayment &&
                                        invoice.remainingAmount > 0 && (
                                            <button
                                                type="button"
                                                className="inv-pay"
                                                disabled={busy}
                                                onClick={() =>
                                                    onPayment(
                                                        invoice.id
                                                    )
                                                }
                                            >
                                                Record payment
                                            </button>
                                        )}
                                </div>
                            </td>
                        </tr>
                    );
                })}
                </tbody>
            </table>
        </div>
    );
}