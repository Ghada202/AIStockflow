import type {
    SalesOrderResponse,
} from "../../../types/commercial";

import {
    SalesOrderStatusBadge,
} from "./SalesOrderStatusBadge";

import {
    canModifySale,
    formatSalesMoney,
} from "../utils/salesValidation";

import type {
    SalesOption,
} from "../utils/salesValidation";

interface Props {
    sales: SalesOrderResponse[];
    customers: SalesOption[];
    warehouses: SalesOption[];
    currentUserId: number;
    canManage: boolean;
    busy?: boolean;

    onView: (id: number) => void;
    onEdit: (id: number) => void;
    onConfirm: (id: number) => void;
    onCancel: (id: number) => void;
    onInvoice?: (id: number) => void;
}

export function SalesOrderTable({
                                    sales,
                                    customers,
                                    warehouses,
                                    currentUserId,
                                    canManage,
                                    busy = false,
                                    onView,
                                    onEdit,
                                    onConfirm,
                                    onCancel,
                                    onInvoice,
                                }: Props) {
    if (!sales.length) {
        return (
            <div className="so-empty">
                No sales orders found.
            </div>
        );
    }

    return (
        <div className="so-table-wrapper">
            <table className="so-table">
                <thead>
                <tr>
                    <th>Reference</th>
                    <th>Customer</th>
                    <th>Warehouse</th>
                    <th>Status</th>
                    <th>Total TTC</th>
                    <th>Actions</th>
                </tr>
                </thead>

                <tbody>
                {sales.map((sale) => {
                    const editable = canModifySale(
                        sale,
                        canManage,
                        currentUserId
                    );

                    return (
                        <tr key={sale.id}>
                            <td>
                                <strong>
                                    {sale.reference}
                                </strong>

                                <small>
                                    {new Date(
                                        sale.createdAt
                                    ).toLocaleDateString()}
                                </small>
                            </td>

                            <td>
                                {customers.find(
                                        (customer) =>
                                            customer.id === sale.customerId
                                    )?.name ??
                                    `#${sale.customerId}`}
                            </td>

                            <td>
                                {warehouses.find(
                                        (warehouse) =>
                                            warehouse.id === sale.warehouseId
                                    )?.name ??
                                    `#${sale.warehouseId}`}
                            </td>

                            <td>
                                <SalesOrderStatusBadge
                                    status={sale.status}
                                />
                            </td>

                            <td>
                                {formatSalesMoney(
                                    sale.totalTtc
                                )}
                            </td>

                            <td>
                                <div className="so-actions">
                                    <button
                                        type="button"
                                        disabled={busy}
                                        onClick={() =>
                                            onView(sale.id)
                                        }
                                    >
                                        View
                                    </button>

                                    {editable && (
                                        <>
                                            <button
                                                type="button"
                                                disabled={busy}
                                                onClick={() =>
                                                    onEdit(sale.id)
                                                }
                                            >
                                                Edit
                                            </button>

                                            <button
                                                type="button"
                                                className="so-primary"
                                                disabled={busy}
                                                onClick={() =>
                                                    onConfirm(sale.id)
                                                }
                                            >
                                                Confirm
                                            </button>

                                            <button
                                                type="button"
                                                className="so-danger"
                                                disabled={busy}
                                                onClick={() =>
                                                    onCancel(sale.id)
                                                }
                                            >
                                                Cancel
                                            </button>
                                        </>
                                    )}

                                    {sale.status === "CONFIRMED" &&
                                        sale.invoiceId != null &&
                                        onInvoice && (
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    onInvoice(
                                                        sale.invoiceId!
                                                    )
                                                }
                                            >
                                                Invoice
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