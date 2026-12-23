import type {
    SalesOrderItemRequest,
} from "../../../types/commercial";

import {
    createEmptySalesItem,
} from "../utils/salesValidation";

import type {
    SalesOption,
    SalesStockOption,
    SalesFormErrors,
} from "../utils/salesValidation";

interface Props {
    items: SalesOrderItemRequest[];
    products: SalesOption[];
    stocks?: SalesStockOption[];
    errors: SalesFormErrors;
    disabled?: boolean;

    onChange: (
        items: SalesOrderItemRequest[]
    ) => void;
}

export function SalesOrderItems({
                                    items,
                                    products,
                                    stocks = [],
                                    errors,
                                    disabled = false,
                                    onChange,
                                }: Props) {
    function updateItem(
        index: number,
        field: keyof SalesOrderItemRequest,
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

    return (
        <section className="so-items">
            <h3>Order items</h3>

            {errors.items && (
                <p className="so-error">
                    {errors.items}
                </p>
            )}

            {items.map((item, index) => {
                const stock = stocks.find(
                    (entry) =>
                        entry.productId === item.productId
                );

                const insufficient =
                    stock !== undefined &&
                    item.quantity >
                    stock.availableQuantity;

                return (
                    <article
                        className="so-item"
                        key={index}
                    >
                        <div className="so-header">
                            <strong>
                                Item {index + 1}
                            </strong>

                            <button
                                type="button"
                                className="so-danger"
                                disabled={
                                    disabled ||
                                    items.length === 1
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

                        <div className="so-form-grid">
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

                                    {item.productId > 0 &&
                                        !products.some(
                                            (product) =>
                                                product.id === item.productId
                                        ) && (
                                            <option
                                                value={item.productId}
                                                disabled
                                            >
                                                Product #{item.productId}
                                            </option>
                                        )}

                                    {products.map(
                                        (product) => (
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
                                        )
                                    )}
                                </select>

                                <small className="so-error">
                                    {errors[
                                        `items[${index}].productId`
                                        ]}
                                </small>
                            </label>

                            <label>
                                Quantity

                                <input
                                    type="number"
                                    min={1}
                                    max={2147483647}
                                    step={1}
                                    value={item.quantity}
                                    disabled={disabled}
                                    onChange={(event) =>
                                        updateItem(
                                            index,
                                            "quantity",
                                            Number(event.target.value)
                                        )
                                    }
                                />

                                <small className="so-error">
                                    {errors[
                                        `items[${index}].quantity`
                                        ]}
                                </small>
                            </label>
                        </div>

                        {stock && (
                            <p className="so-muted">
                                Available stock:{" "}
                                {stock.availableQuantity}
                            </p>
                        )}

                        {insufficient && (
                            <div
                                className="so-alert so-alert-warning"
                                role="status"
                            >
                                Requested quantity exceeds
                                the currently available stock.
                                Confirmation may be rejected.
                            </div>
                        )}
                    </article>
                );
            })}

            <button
                type="button"
                disabled={
                    disabled ||
                    items.length >= 200
                }
                onClick={() =>
                    onChange([
                        ...items,
                        createEmptySalesItem(),
                    ])
                }
            >
                + Add product
            </button>

            <small className="so-muted">
                {items.length} / 200 items
            </small>
        </section>
    );
}