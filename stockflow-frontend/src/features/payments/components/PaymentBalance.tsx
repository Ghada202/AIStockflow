import {
    formatPaymentMoney,
    getPaymentProgress,
} from "../utils/paymentCalculations";

import type {
    PaymentBalanceData,
} from "../utils/paymentCalculations";

import {
    PaymentStatusBadge,
} from "./PaymentStatusBadge";

interface Props {
    balance: PaymentBalanceData;
    estimated?: boolean;
}

export function PaymentBalance({
                                   balance,
                                   estimated = false,
                               }: Props) {
    const progress = getPaymentProgress(
        balance.total,
        balance.paid
    );

    return (
        <section className="pay-balance">
            <header className="pay-header">
                <h3>Payment balance</h3>

                <PaymentStatusBadge
                    status={balance.status}
                />
            </header>

            <div className="pay-stats">
                <article className="pay-stat">
                    <span>Total TTC</span>

                    <strong>
                        {formatPaymentMoney(
                            balance.total
                        )}
                    </strong>
                </article>

                <article className="pay-stat">
                    <span>Paid amount</span>

                    <strong className="pay-success">
                        {formatPaymentMoney(
                            balance.paid
                        )}
                    </strong>
                </article>

                <article className="pay-stat">
                    <span>Remaining amount</span>

                    <strong className="pay-warning">
                        {formatPaymentMoney(
                            balance.remaining
                        )}
                    </strong>
                </article>
            </div>

            <progress
                className="pay-progress"
                max={100}
                value={progress}
                aria-label="Payment progress"
            />

            <small className="pay-muted">
                {progress.toFixed(1)}% paid
            </small>

            {estimated && (
                <p className="pay-muted">
                    Balance calculated from the purchase
                    total and recorded payments.
                    Final validation is performed
                    by the server.
                </p>
            )}
        </section>
    );
}