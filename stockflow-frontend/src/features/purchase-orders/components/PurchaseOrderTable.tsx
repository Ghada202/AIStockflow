import type {
    PurchaseOrderResponse,
    PurchaseOrderSummaryResponse,
} from "../../../types/commercial";

import {
    PurchaseOrderStatusBadge,
} from "./PurchaseOrderStatusBadge";

import type {
    PurchaseOption,
} from "./PurchaseOrderFilters";

import {
    formatTnd,
} from "../utils/purchaseCalculations";

export type PurchaseRow =
    | PurchaseOrderResponse
    | PurchaseOrderSummaryResponse;

interface Props {
    purchases: PurchaseRow[];
    suppliers: PurchaseOption[];
    warehouses: PurchaseOption[];
    canManage: boolean;
    busy?: boolean;

    onView: (id: number) => void;
    onEdit: (id: number) => void;
    onConfirm: (id: number) => void;
    onCancel: (id: number) => void;
}

export function PurchaseOrderTable({
                                       purchases,
                                       suppliers,
                                       warehouses,
                                       canManage,
                                       busy = false,
                                       onView,
                                       onEdit,
                                       onConfirm,
                                       onCancel,
                                   }: Props) {
    if (!purchases.length) {
        return (
            <div className="po-empty">
                No purchase orders found.
            </div>
        );
    }

    return (
        <div className="po-table-wrapper">
            <table className="po-table">
                <thead>
                <tr>
                    <th>Reference</th>
                    <th>Supplier</th>
                    <th>Warehouse</th>
                    <th>Status</th>
                    <th>Received</th>

                    {canManage && <th>Total TTC</th>}

                    <th>Actions</th>
                </tr>
                </thead>

                <tbody>
                {purchases.map((purchase) => {
                    const ordered = purchase.items.reduce(
                        (sum, item) => sum + item.quantity,
                        0
                    );

                    const received = purchase.items.reduce(
                        (sum, item) =>
                            sum + item.receivedQuantity,
                        0
                    );

                    return (
                        <tr key={purchase.id}>
                            <td>
                                <strong>{purchase.reference}</strong>
                            </td>

                            <td>
                                {suppliers.find(
                                    (supplier) =>
                                        supplier.id === purchase.supplierId
                                )?.name ?? `#${purchase.supplierId}`}
                            </td>

                            <td>
                                {warehouses.find(
                                    (warehouse) =>
                                        warehouse.id === purchase.warehouseId
                                )?.name ?? `#${purchase.warehouseId}`}
                            </td>

                            <td>
                                <PurchaseOrderStatusBadge
                                    status={purchase.status}
                                />
                            </td>

                            <td>
                                <progress
                                    max={Math.max(ordered, 1)}
                                    value={received}
                                />

                                <small>
                                    {received} / {ordered}
                                </small>
                            </td>

                            {canManage && (
                                <td>
                                    {"totalTtc" in purchase
                                        ? formatTnd(purchase.totalTtc)
                                        : "—"}
                                </td>
                            )}

                            <td>
                                <div className="po-actions">
                                    <button
                                        type="button"
                                        disabled={busy}
                                        onClick={() =>
                                            onView(purchase.id)
                                        }
                                    >
                                        View
                                    </button>

                                    {canManage &&
                                        purchase.status === "DRAFT" && (
                                            <>
                                                <button
                                                    type="button"
                                                    disabled={busy}
                                                    onClick={() =>
                                                        onEdit(purchase.id)
                                                    }
                                                >
                                                    Edit
                                                </button>

                                                <button
                                                    type="button"
                                                    className="po-primary"
                                                    disabled={busy}
                                                    onClick={() =>
                                                        onConfirm(purchase.id)
                                                    }
                                                >
                                                    Confirm
                                                </button>
                                            </>
                                        )}

                                    {canManage &&
                                        (
                                            purchase.status === "DRAFT" ||
                                            purchase.status === "CONFIRMED"
                                        ) && (
                                            <button
                                                type="button"
                                                className="po-danger"
                                                disabled={busy}
                                                onClick={() =>
                                                    onCancel(purchase.id)
                                                }
                                            >
                                                Cancel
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