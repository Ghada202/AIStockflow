import type {
    OrderAmounts,
} from "../../../types/commercial";

import {
    formatTnd,
} from "../utils/purchaseCalculations";

interface Props {
    totals: OrderAmounts;
    estimated?: boolean;
}

export function PurchaseOrderTotals({
                                        totals,
                                        estimated = false,
                                    }: Props) {
    return (
        <section className="po-totals">
            <h3>
                {estimated
                    ? "Estimated totals"
                    : "Order totals"}
            </h3>

            <div>
                <span>Total HT</span>

                <strong>
                    {formatTnd(totals.totalHt)}
                </strong>
            </div>

            <div>
                <span>Total VAT</span>

                <strong>
                    {formatTnd(totals.totalTax)}
                </strong>
            </div>

            <div className="po-grand-total">
                <span>Total TTC</span>

                <strong>
                    {formatTnd(totals.totalTtc)}
                </strong>
            </div>
        </section>
    );
}