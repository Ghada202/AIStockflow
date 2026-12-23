import type {
    PurchaseReceiptResponse,
} from "../../../types/commercial";

interface Props {
    receipts: PurchaseReceiptResponse[];

    onView: (id: number) => void;
}

export function PurchaseReceiptTable({
                                         receipts,
                                         onView,
                                     }: Props) {
    if (receipts.length === 0) {
        return (
            <div className="pr-empty">
                <h3>No receipts yet</h3>

                <p>
                    No reception has been recorded
                    for this purchase order.
                </p>
            </div>
        );
    }

    return (
        <div className="pr-table-wrapper">
            <table className="pr-table">
                <thead>
                <tr>
                    <th>Receipt reference</th>
                    <th>Received at</th>
                    <th>Received by</th>
                    <th>Products</th>
                    <th>Total units</th>
                    <th>Actions</th>
                </tr>
                </thead>

                <tbody>
                {receipts.map((receipt) => {
                    const totalUnits =
                        receipt.items.reduce(
                            (sum, item) =>
                                sum + item.quantity,
                            0
                        );

                    return (
                        <tr key={receipt.id}>
                            <td>
                                <strong>
                                    {receipt.reference}
                                </strong>
                            </td>

                            <td>
                                {new Date(
                                    receipt.receivedAt
                                ).toLocaleString()}
                            </td>

                            <td>
                                #{receipt.receivedById}
                            </td>

                            <td>
                                {receipt.items.length}
                            </td>

                            <td>
                                {totalUnits}
                            </td>

                            <td>
                                <button
                                    type="button"
                                    onClick={() =>
                                        onView(receipt.id)
                                    }
                                >
                                    View details
                                </button>
                            </td>
                        </tr>
                    );
                })}
                </tbody>
            </table>
        </div>
    );
}