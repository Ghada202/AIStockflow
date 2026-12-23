import type {
    PurchaseOrderSummaryResponse,
} from "../../../types/commercial";

import type {
    ReceiptQuantities,
    ReceiptFormErrors,
} from "../utils/receiptValidation";

interface Props {
    purchase: PurchaseOrderSummaryResponse;

    quantities: ReceiptQuantities;

    errors: ReceiptFormErrors;

    disabled?: boolean;

    onChange: (
        itemId: number,
        quantity: number
    ) => void;
}

export function ReceiptItems({
                                 purchase,
                                 quantities,
                                 errors,
                                 disabled = false,
                                 onChange,
                             }: Props) {
    return (
        <div className="pr-table-wrapper">
            <table className="pr-table">
                <thead>
                <tr>
                    <th>Product</th>
                    <th>Ordered</th>
                    <th>Received</th>
                    <th>Remaining</th>
                    <th>Receive now</th>
                </tr>
                </thead>

                <tbody>
                {purchase.items.map((item) => {
                    const error =
                        errors[`item-${item.id}`];

                    return (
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
                                {item.receivedQuantity}
                            </td>

                            <td>
                                {item.remainingQuantity}
                            </td>

                            <td>
                                <input
                                    type="number"
                                    min={0}
                                    max={item.remainingQuantity}
                                    step={1}
                                    className={
                                        error
                                            ? "pr-quantity pr-invalid"
                                            : "pr-quantity"
                                    }
                                    aria-label={
                                        `Receive ${item.productName}`
                                    }
                                    aria-invalid={
                                        Boolean(error)
                                    }
                                    value={
                                        quantities[item.id] ?? 0
                                    }
                                    disabled={
                                        disabled ||
                                        item.remainingQuantity === 0
                                    }
                                    onChange={(event) =>
                                        onChange(
                                            item.id,
                                            Number(
                                                event.target.value
                                            )
                                        )
                                    }
                                />

                                {error && (
                                    <small className="pr-error">
                                        {error}
                                    </small>
                                )}
                            </td>
                        </tr>
                    );
                })}
                </tbody>
            </table>
        </div>
    );
}