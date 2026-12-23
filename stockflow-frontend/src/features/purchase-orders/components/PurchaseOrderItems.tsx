import type {
    PurchaseOrderItemRequest,
} from "../../../types/commercial";

import type {
    PurchaseOption,
} from "./PurchaseOrderFilters";

import {
    createEmptyPurchaseItem,
} from "../utils/purchaseValidation";

import type {
    PurchaseFormErrors,
} from "../utils/purchaseValidation";

import {
    calculatePurchaseLine,
    formatTnd,
} from "../utils/purchaseCalculations";

interface Props {
    items: PurchaseOrderItemRequest[];
    products: PurchaseOption[];
    errors: PurchaseFormErrors;
    disabled?: boolean;

    onChange: (
        items: PurchaseOrderItemRequest[]
    ) => void;
}

export function PurchaseOrderItems({
                                       items,
                                       products,
                                       errors,
                                       disabled = false,
                                       onChange,
                                   }: Props) {
    function updateItem(
        index: number,
        field: keyof PurchaseOrderItemRequest,
        value: number
    ) {
        onChange(
            items.map((item, position) =>
                position === index
                    ? { ...item, [field]: value }
                    : item
            )
        );
    }

    const numericFields = [
        {
            key: "quantity",
            label: "Quantity",
            step: 1,
            min: 1,
        },
        {
            key: "unitPrice",
            label: "Unit price",
            step: 0.001,
            min: 0,
        },
        {
            key: "discountRate",
            label: "Discount %",
            step: 0.01,
            min: 0,
        },
        {
            key: "taxRate",
            label: "VAT %",
            step: 0.01,
            min: 0,
        },
    ] as const;

    return (
        <div className="po-items">
            <h3>Order items</h3>

            {errors.items && (
                <p className="po-error">{errors.items}</p>
            )}

            {items.map((item, index) => {
                const amounts =
                    calculatePurchaseLine(item);

                return (
                    <article
                        className="po-item"
                        key={index}
                    >
                        <div className="po-item-header">
                            <strong>Item {index + 1}</strong>

                            <button
                                type="button"
                                className="po-danger"
                                disabled={
                                    disabled || items.length === 1
                                }
                                onClick={() =>
                                    onChange(
                                        items.filter(
                                            (_, position) =>
                                                position !== index
                                        )
                                    )
                                }
                            >
                                Remove
                            </button>
                        </div>

                        <label>
                            Product

                            <select
                                value={item.productId}
                                disabled={disabled}
                                onChange={(event) =>
                                    updateItem(
                                        index,
                                        "productId",
                                        Number(event.target.value)
                                    )
                                }
                            >
                                <option value={0}>
                                    Select product
                                </option>

                                {products.map((product) => (
                                    <option
                                        key={product.id}
                                        value={product.id}
                                        disabled={items.some(
                                            (other, position) =>
                                                position !== index &&
                                                other.productId === product.id
                                        )}
                                    >
                                        {product.name}
                                    </option>
                                ))}
                            </select>

                            <small className="po-error">
                                {errors[`items[${index}].productId`]}
                            </small>
                        </label>

                        <div className="po-item-grid">
                            {numericFields.map((field) => (
                                <label key={field.key}>
                                    {field.label}

                                    <input
                                        type="number"
                                        min={field.min}
                                        step={field.step}
                                        disabled={disabled}
                                        value={item[field.key]}
                                        onChange={(event) =>
                                            updateItem(
                                                index,
                                                field.key,
                                                Number(event.target.value)
                                            )
                                        }
                                    />

                                    <small className="po-error">
                                        {
                                            errors[
                                                `items[${index}].${field.key}`
                                                ]
                                        }
                                    </small>
                                </label>
                            ))}
                        </div>

                        <div className="po-line-total">
              <span>
                HT: {formatTnd(amounts.lineHt)}
              </span>

                            <span>
                VAT: {formatTnd(amounts.lineTax)}
              </span>

                            <strong>
                                TTC: {formatTnd(amounts.lineTtc)}
                            </strong>
                        </div>
                    </article>
                );
            })}

            <button
                type="button"
                disabled={disabled}
                onClick={() =>
                    onChange([
                        ...items,
                        createEmptyPurchaseItem(),
                    ])
                }
            >
                + Add product
            </button>
        </div>
    );
}