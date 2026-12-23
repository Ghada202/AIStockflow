import type {
    InvoiceItemResponse,
} from "../../../types/commercial";

import {
    formatInvoiceMoney,
} from "../utils/invoiceUtils";

interface Props {
    items: InvoiceItemResponse[];
}

export function InvoiceItems({
                                 items,
                             }: Props) {
    return (
        <section className="inv-items">
            <h3>Invoice items</h3>

            <div className="inv-table-wrapper">
                <table className="inv-table">
                    <thead>
                    <tr>
                        <th>Product</th>
                        <th>Quantity</th>
                        <th>Unit price</th>
                        <th>Discount rate</th>
                        <th>VAT rate</th>
                        <th>Total HT</th>
                        <th>VAT amount</th>
                        <th>Total TTC</th>
                    </tr>
                    </thead>

                    <tbody>
                    {items.map((item) => (
                        <tr key={item.id}>
                            <td>
                                <strong>
                                    {item.productName}
                                </strong>

                                <small>
                                    {item.productSku}
                                </small>
                            </td>

                            <td>
                                {item.quantity}
                            </td>

                            <td>
                                {formatInvoiceMoney(
                                    item.unitPrice
                                )}
                            </td>

                            <td>
                                {item.discountRate}
                            </td>

                            <td>
                                {item.taxRate}
                            </td>

                            <td>
                                {formatInvoiceMoney(
                                    item.lineHt
                                )}
                            </td>

                            <td>
                                {formatInvoiceMoney(
                                    item.lineTax
                                )}
                            </td>

                            <td>
                                <strong>
                                    {formatInvoiceMoney(
                                        item.lineTtc
                                    )}
                                </strong>
                            </td>
                        </tr>
                    ))}

                    {items.length === 0 && (
                        <tr>
                            <td colSpan={8}>
                                No invoice items.
                            </td>
                        </tr>
                    )}
                    </tbody>
                </table>
            </div>
        </section>
    );
}