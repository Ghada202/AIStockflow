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
    SalesOrderRequest,
    SalesOrderResponse,
} from "../../../types/commercial";

import {
    getCommercialErrorMessage,
    getCommercialFieldErrors,
} from "../../../hooks/commercial";

import {
    createEmptySale,
    validateSale,
} from "../utils/salesValidation";

import type {
    SalesOption,
    SalesStockOption,
    SalesFormErrors,
} from "../utils/salesValidation";

import {
    SalesOrderItems,
} from "./SalesOrderItems";

interface Props {
    sale?: SalesOrderResponse | null;
    customers: SalesOption[];
    warehouses: SalesOption[];
    products: SalesOption[];

    stocksByWarehouse?: Record<
        number,
        SalesStockOption[]
    >;

    onSubmit: (
        request: SalesOrderRequest
    ) => Promise<void>;

    onClose: () => void;
}

export function SalesOrderForm({
                                   sale,
                                   customers,
                                   warehouses,
                                   products,
                                   stocksByWarehouse = {},
                                   onSubmit,
                                   onClose,
                               }: Props) {
    const titleId = useId();

    const dialogRef =
        useRef<HTMLDialogElement>(null);

    const submittingRef = useRef(false);

    const [form, setForm] =
        useState<SalesOrderRequest>(() =>
            sale
                ? {
                    customerId: sale.customerId,
                    warehouseId: sale.warehouseId,
                    items: sale.items.map((item) => ({
                        productId: item.productId,
                        quantity: item.quantity,
                    })),
                }
                : createEmptySale()
        );

    const [errors, setErrors] =
        useState<SalesFormErrors>({});

    const [serverError, setServerError] =
        useState("");

    const [saving, setSaving] =
        useState(false);

    useEffect(() => {
        const dialog = dialogRef.current;

        if (dialog && !dialog.open) {
            dialog.showModal();
        }

        return () => {
            if (dialog?.open) {
                dialog.close();
            }
        };
    }, []);

    async function handleSubmit(
        event: FormEvent<HTMLFormElement>
    ) {
        event.preventDefault();

        if (submittingRef.current) return;

        const validation = validateSale(form);

        setErrors(validation);

        if (Object.keys(validation).length > 0) {
            return;
        }

        submittingRef.current = true;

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
            submittingRef.current = false;
            setSaving(false);
        }
    }

    const totalUnits = form.items.reduce(
        (sum, item) => sum + item.quantity,
        0
    );

    return (
        <dialog
            ref={dialogRef}
            className="so-modal"
            aria-labelledby={titleId}
            onCancel={(event) => {
                event.preventDefault();

                if (!submittingRef.current) {
                    onClose();
                }
            }}
        >
            <header className="so-header">
                <h2 id={titleId}>
                    {sale
                        ? "Edit sales order"
                        : "New sales order"}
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
                    <div
                        className="so-alert so-alert-error"
                        role="alert"
                    >
                        {serverError}
                    </div>
                )}

                <div className="so-form-grid">
                    <label>
                        Customer *

                        <select
                            value={form.customerId}
                            disabled={saving}
                            onChange={(event) => {
                                setForm((previous) => ({
                                    ...previous,
                                    customerId:
                                        Number(event.target.value),
                                }));

                                setErrors({});
                            }}
                        >
                            <option value={0}>
                                Select customer
                            </option>

                            {form.customerId > 0 &&
                                !customers.some(
                                    (customer) =>
                                        customer.id === form.customerId
                                ) && (
                                    <option
                                        value={form.customerId}
                                        disabled
                                    >
                                        Customer #{form.customerId}
                                    </option>
                                )}

                            {customers.map(
                                (customer) => (
                                    <option
                                        key={customer.id}
                                        value={customer.id}
                                    >
                                        {customer.name}
                                    </option>
                                )
                            )}
                        </select>

                        <small className="so-error">
                            {errors.customerId}
                        </small>
                    </label>

                    <label>
                        Warehouse *

                        <select
                            value={form.warehouseId}
                            disabled={saving}
                            onChange={(event) => {
                                setForm((previous) => ({
                                    ...previous,
                                    warehouseId:
                                        Number(event.target.value),
                                }));

                                setErrors({});
                            }}
                        >
                            <option value={0}>
                                Select warehouse
                            </option>

                            {form.warehouseId > 0 &&
                                !warehouses.some(
                                    (warehouse) =>
                                        warehouse.id === form.warehouseId
                                ) && (
                                    <option
                                        value={form.warehouseId}
                                        disabled
                                    >
                                        Warehouse #{form.warehouseId}
                                    </option>
                                )}

                            {warehouses.map(
                                (warehouse) => (
                                    <option
                                        key={warehouse.id}
                                        value={warehouse.id}
                                    >
                                        {warehouse.name}
                                    </option>
                                )
                            )}
                        </select>

                        <small className="so-error">
                            {errors.warehouseId}
                        </small>
                    </label>
                </div>

                <SalesOrderItems
                    items={form.items}
                    products={products}
                    stocks={
                        stocksByWarehouse[
                            form.warehouseId
                            ] ?? []
                    }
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

                <section className="so-totals">
                    <div>
                        <span>Total units</span>

                        <strong>{totalUnits}</strong>
                    </div>

                    <p className="so-muted">
                        Prices, discounts and taxes are
                        calculated by the server.
                        Saving a draft does not deduct
                        or reserve inventory.
                    </p>
                </section>

                <footer className="so-footer">
                    <button
                        type="button"
                        disabled={saving}
                        onClick={onClose}
                    >
                        Cancel
                    </button>

                    <button
                        type="submit"
                        className="so-primary"
                        disabled={saving}
                    >
                        {saving
                            ? "Saving..."
                            : sale
                                ? "Save changes"
                                : "Create draft"}
                    </button>
                </footer>
            </form>
        </dialog>
    );
}