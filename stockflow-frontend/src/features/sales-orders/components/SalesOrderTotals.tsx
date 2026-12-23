import type {
    OrderAmounts,
} from "../../../types/commercial";

import {
    formatSalesMoney,
} from "../utils/salesValidation";

interface Props {
    totals: OrderAmounts;
}

export function SalesOrderTotals({
                                     totals,
                                 }: Props) {
    return (
        <section className="so-totals">
            <h3>Sales totals</h3>

            <div>
                <span>Total HT</span>

                <strong>
                    {formatSalesMoney(totals.totalHt)}
                </strong>
            </div>

            <div>
                <span>Total VAT</span>

                <strong>
                    {formatSalesMoney(totals.totalTax)}
                </strong>
            </div>

            <div className="so-grand-total">
                <span>Total TTC</span>

                <strong>
                    {formatSalesMoney(totals.totalTtc)}
                </strong>
            </div>
        </section>
    );
}