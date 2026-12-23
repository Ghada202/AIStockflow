import {
    useEffect,
    useRef,
    useState,
    useId,
} from "react";

import type {
    FormEvent,
} from "react";

import type {
    PurchaseOrderRequest,
    PurchaseOrderResponse,
} from "../../../types/commercial";

import {
    getCommercialErrorMessage,
    getCommercialFieldErrors,
} from "../../../hooks/commercial";

import {
    createEmptyPurchase,
    validatePurchase,
} from "../utils/purchaseValidation";

import type {
    PurchaseFormErrors,
} from "../utils/purchaseValidation";

import {
    calculatePurchaseTotals,
} from "../utils/purchaseCalculations";

import type {
    PurchaseOption,
} from "./PurchaseOrderFilters";

import {
    PurchaseOrderItems,
} from "./PurchaseOrderItems";

import {
    PurchaseOrderTotals,
} from "./PurchaseOrderTotals";

interface Props {
    purchase?: PurchaseOrderResponse | null;
    suppliers: PurchaseOption[];
    warehouses: PurchaseOption[];
    products: PurchaseOption[];

    onSubmit: (
        request: PurchaseOrderRequest
    ) => Promise<void>;

    onClose: () => void;
}

export function PurchaseOrderForm({
                                      purchase,
                                      suppliers,
                                      warehouses,
                                      products,
                                      onSubmit,
                                      onClose,
                                  }: Props) {
    const titleId = useId();

    const dialogRef =
        useRef<HTMLDialogElement>(null);

    const [form, setForm] =
        useState<PurchaseOrderRequest>(() =>
            purchase
                ? {
                    supplierId: purchase.supplierId,
                    warehouseId: purchase.warehouseId,
                    items: purchase.items.map((item) => ({
                        productId: item.productId,
                        quantity: item.quantity,
                        unitPrice: item.unitPrice,
                        discountRate: item.discountRate,
                        taxRate: item.taxRate,
                    })),
                }
                : createEmptyPurchase()
        );

    const [errors, setErrors] =
        useState<PurchaseFormErrors>({});

    const [serverError, setServerError] =
        useState("");

    const [saving, setSaving] =
        useState(false);

    useEffect(() => {
        const dialog = dialogRef.current;

        dialog?.showModal();

        return () => dialog?.close();
    }, []);

    async function handleSubmit(
        event: FormEvent<HTMLFormElement>
    ) {
        event.preventDefault();

        if (saving) return;

        const validation = validatePurchase(form);

        setErrors(validation);

        if (Object.keys(validation).length) {
            return;
        }

        setSaving(true);
        setServerError("");

        try {
            await onSubmit(form);
        } catch (error) {
            setServerError(
                getCommercialErrorMessage(error)
            );

            setErrors(
                getCommercialFieldErrors(error)
            );
        } finally {
            setSaving(false);
        }
    }

    return (
        <dialog
            ref={dialogRef}
            className="po-modal"
            aria-labelledby={titleId}
            onCancel={(event) => {
                event.preventDefault();

                if (!saving) onClose();
            }}
        >
            <header className="po-header">
                <h2 id={titleId}>
                    {purchase
                        ? "Edit purchase order"
                        : "New purchase order"}
                </h2>

                <button
                    type="button"
                    disabled={saving}
                    onClick={onClose}
                >
                    Close
                </button>
            </header>

            <form
                onSubmit={handleSubmit}
                noValidate
            >
                {serverError && (
                    <p role="alert" className="po-error">
                        {serverError}
                    </p>
                )}

                <div className="po-form-grid">
                    <label>
                        Supplier *

                        <select
                            value={form.supplierId}
                            disabled={saving}
                            onChange={(event) =>
                                setForm((previous) => ({
                                    ...previous,
                                    supplierId:
                                        Number(event.target.value),
                                }))
                            }
                        >
                            <option value={0}>
                                Select supplier
                            </option>

                            {suppliers.map((supplier) => (
                                <option
                                    key={supplier.id}
                                    value={supplier.id}
                                >
                                    {supplier.name}
                                </option>
                            ))}
                        </select>

                        <small className="po-error">
                            {errors.supplierId}
                        </small>
                    </label>

                    <label>
                        Warehouse *

                        <select
                            value={form.warehouseId}
                            disabled={saving}
                            onChange={(event) =>
                                setForm((previous) => ({
                                    ...previous,
                                    warehouseId:
                                        Number(event.target.value),
                                }))
                            }
                        >
                            <option value={0}>
                                Select warehouse
                            </option>

                            {warehouses.map((warehouse) => (
                                <option
                                    key={warehouse.id}
                                    value={warehouse.id}
                                >
                                    {warehouse.name}
                                </option>
                            ))}
                        </select>

                        <small className="po-error">
                            {errors.warehouseId}
                        </small>
                    </label>
                </div>

                <PurchaseOrderItems
                    items={form.items}
                    products={products}
                    errors={errors}
                    disabled={saving}
                    onChange={(items) => {
                        setForm((previous) => ({
                            ...previous,
                            items,
                        }));

                        setErrors({});
                    }}
                />

                <PurchaseOrderTotals
                    totals={calculatePurchaseTotals(form.items)}
                    estimated
                />

                <footer className="po-footer">
                    <button
                        type="button"
                        disabled={saving}
                        onClick={onClose}
                    >
                        Cancel
                    </button>

                    <button
                        type="submit"
                        className="po-primary"
                        disabled={saving}
                    >
                        {saving
                            ? "Saving..."
                            : purchase
                                ? "Save changes"
                                : "Create draft"}
                    </button>
                </footer>
            </form>
        </dialog>
    );
}