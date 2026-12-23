import {
    useState,
} from "react";

import type {
    PaymentResponse,
    InvoicePaymentResponse,
    PaymentMethod,
} from "../../../types/commercial";

import {
    PAYMENT_METHODS,
    PAYMENT_METHOD_LABELS,
    formatPaymentMoney,
    formatPaymentDate,
} from "../utils/paymentCalculations";

import {
    PaymentMethodBadge,
} from "./PaymentMethodBadge";

export type PaymentHistoryItem =
    PaymentResponse | InvoicePaymentResponse;

interface Props {
    payments: readonly PaymentHistoryItem[];

    onView: (id: number) => void;
}

export function PaymentHistory({
                                   payments,
                                   onView,
                               }: Props) {
    const [keyword, setKeyword] =
        useState("");

    const [method, setMethod] =
        useState<PaymentMethod | "ALL">("ALL");

    const normalized =
        keyword.trim().toLowerCase();

    const filtered = payments
        .filter((payment) => {
            const matchesMethod =
                method === "ALL" ||
                payment.method === method;

            const matchesKeyword =
                !normalized ||
                String(payment.id).includes(
                    normalized
                ) ||
                (
                    payment.reference ?? ""
                )
                    .toLowerCase()
                    .includes(normalized);

            return (
                matchesMethod &&
                matchesKeyword
            );
        })
        .sort(
            (a, b) =>
                Date.parse(b.paidAt) -
                Date.parse(a.paidAt) ||
                b.id - a.id
        );

    return (
        <section className="pay-panel">
            <header className="pay-header">
                <h3>Payment history</h3>

                <span className="pay-muted">
                    {payments.length} transactions
                </span>
            </header>

            <div className="pay-filters">
                <input
                    type="search"
                    aria-label="Search payment history"
                    placeholder="Search ID or reference..."
                    value={keyword}
                    onChange={(event) =>
                        setKeyword(event.target.value)
                    }
                />

                <select
                    aria-label="Filter payment method"
                    value={method}
                    onChange={(event) =>
                        setMethod(
                            event.target.value as
                                PaymentMethod | "ALL"
                        )
                    }
                >
                    <option value="ALL">
                        All methods
                    </option>

                    {PAYMENT_METHODS.map(
                        (value) => (
                            <option
                                key={value}
                                value={value}
                            >
                                {
                                    PAYMENT_METHOD_LABELS[
                                        value
                                        ]
                                }
                            </option>
                        )
                    )}
                </select>
            </div>

            {filtered.length === 0 ? (
                <div className="pay-empty">
                    No payments found.
                </div>
            ) : (
                <div className="pay-table-wrapper">
                    <table className="pay-table">
                        <thead>
                        <tr>
                            <th>Payment ID</th>
                            <th>Date</th>
                            <th>Method</th>
                            <th>Reference</th>
                            <th>Amount</th>
                            <th>Recorded by</th>
                            <th>Actions</th>
                        </tr>
                        </thead>

                        <tbody>
                        {filtered.map(
                            (payment) => (
                                <tr key={payment.id}>
                                    <td>
                                        #{payment.id}
                                    </td>

                                    <td>
                                        {formatPaymentDate(
                                            payment.paidAt
                                        )}
                                    </td>

                                    <td>
                                        <PaymentMethodBadge
                                            method={
                                                payment.method
                                            }
                                        />
                                    </td>

                                    <td>
                                        {
                                            payment.reference ||
                                            "—"
                                        }
                                    </td>

                                    <td className="pay-success">
                                        <strong>
                                            {formatPaymentMoney(
                                                payment.amount
                                            )}
                                        </strong>
                                    </td>

                                    <td>
                                        User #
                                        {payment.recordedById}
                                    </td>

                                    <td>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                onView(
                                                    payment.id
                                                )
                                            }
                                        >
                                            View
                                        </button>
                                    </td>
                                </tr>
                            )
                        )}
                        </tbody>
                    </table>
                </div>
            )}
        </section>
    );
}