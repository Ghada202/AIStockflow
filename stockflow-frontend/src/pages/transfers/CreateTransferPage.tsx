import { useNavigate } from "react-router-dom";

import {
    useForm,
    useFieldArray,
    useWatch,
} from "react-hook-form";

import { zodResolver } from "@hookform/resolvers/zod";

import {
    Plus,
    Trash2,
    ArrowRight,
    Send,
} from "lucide-react";

import { useAuth } from "../../context/Auth";
import { useWarehouse } from "../../context/WarehouseContext";

import {
    PageHeader,
    Button,
    Select,
    Input,
    Textarea,
    LoadingSpinner,
    ErrorState,
} from "../../components/ui";

import {
    transferSchema,
    type TransferFormValues,
} from "../../features/transfers/schemas/transfer.schema";

import {
    useCreateTransfer,
} from "../../features/transfers/hooks/useTransfers";

import {
    useWarehouseStocks,
} from "../../features/warehouse-stocks/hooks/useWarehouseStocks";

export default function CreateTransferPage() {
    const navigate = useNavigate();
    const { user } = useAuth();

    const {
        warehouses,
        selectedWarehouseId,
        loading,
        isError,
        refreshWarehouses,
    } = useWarehouse();

    const mutation = useCreateTransfer();

    const {
        register,
        control,
        handleSubmit,
        setValue,
        setError,
        formState: {
            errors,
            isSubmitting,
        },
    } = useForm<TransferFormValues>({
        resolver: zodResolver(transferSchema),

        defaultValues: {
            sourceWarehouseId:
                selectedWarehouseId ?? 0,

            destinationWarehouseId: 0,
            reason: "",
            items: [
                {
                    productId: 0,
                    quantity: 1,
                },
            ],
        },
    });

    const {
        fields,
        append,
        remove,
        replace,
    } = useFieldArray({
        control,
        name: "items",
    });

    const sourceId = useWatch({
        control,
        name: "sourceWarehouseId",
    });

    const destinationId = useWatch({
        control,
        name: "destinationWarehouseId",
    });

    const items = useWatch({
        control,
        name: "items",
    });

    const stockQuery = useWarehouseStocks(
        sourceId > 0 ? sourceId : null,
        user?.role
    );

    const stocks = stockQuery.data ?? [];

    const availableStocks = stocks.filter(
        (stock) => stock.quantity > 0
    );

    const busy =
        mutation.isPending || isSubmitting;

    const totalQuantity = items.reduce(
        (sum, item) =>
            sum + (
                Number.isFinite(item.quantity)
                    ? item.quantity
                    : 0
            ),
        0
    );

    const source = warehouses.find(
        (warehouse) => warehouse.id === sourceId
    );

    const destination = warehouses.find(
        (warehouse) =>
            warehouse.id === destinationId
    );

    const submit = async (
        values: TransferFormValues
    ) => {
        if (!source || !destination) {
            toastWarehouseError();
            return;
        }

        if (!stockQuery.data || stockQuery.isError) {
            return;
        }

        let valid = true;

        values.items.forEach((item, index) => {
            const stock = stocks.find(
                (row) =>
                    row.productId === item.productId
            );

            if (
                !stock ||
                item.quantity > stock.quantity
            ) {
                setError(
                    `items.${index}.quantity`,
                    {
                        message:
                            "Insufficient available stock",
                    }
                );

                valid = false;
            }
        });

        if (!valid) return;

        try {
            const transfer =
                await mutation.mutateAsync({
                    sourceWarehouseId:
                    values.sourceWarehouseId,

                    destinationWarehouseId:
                    values.destinationWarehouseId,

                    reason: values.reason || null,

                    items: values.items,
                });

            navigate(`/transfers/${transfer.id}`);
        } catch {
            // API errors are displayed by the mutation.
        }
    };

    function toastWarehouseError() {
        setError("destinationWarehouseId", {
            message:
                "Select two valid active warehouses",
        });
    }

    if (loading) {
        return <LoadingSpinner />;
    }

    if (isError && warehouses.length === 0) {
        return (
            <ErrorState
                onRetry={() => {
                    void refreshWarehouses();
                }}
            />
        );
    }

    return (
        <div className="tr-page">
            <PageHeader
                title="Create stock transfer"
                description="Move products between warehouses."
                backTo="/transfers"
                breadcrumbs={[
                    {
                        label: "Transfers",
                        href: "/transfers",
                    },
                    {
                        label: "New transfer",
                    },
                ]}
            />

            <form
                onSubmit={handleSubmit(submit)}
                className="tr-form"
                noValidate
            >
                <section className="tr-panel">
                    <h2>Warehouse selection</h2>

                    <div className="tr-warehouse-grid">
                        <Select
                            label="Source warehouse"
                            placeholder="Select source"
                            disabled={busy}
                            value={sourceId || ""}
                            options={warehouses.map(
                                (warehouse) => ({
                                    value: warehouse.id,
                                    label:
                                        `${warehouse.code} — ${warehouse.name}`,
                                })
                            )}
                            onChange={(event) => {
                                setValue(
                                    "sourceWarehouseId",
                                    Number(event.target.value),
                                    { shouldValidate: true }
                                );

                                setValue(
                                    "destinationWarehouseId",
                                    0
                                );

                                replace([
                                    {
                                        productId: 0,
                                        quantity: 1,
                                    },
                                ]);
                            }}
                            error={
                                errors.sourceWarehouseId
                                    ?.message
                            }
                        />

                        <div className="tr-arrow">
                            <ArrowRight size={24} />
                        </div>

                        <Select
                            label="Destination warehouse"
                            placeholder="Select destination"
                            disabled={busy || !sourceId}
                            value={destinationId || ""}
                            options={warehouses
                                .filter(
                                    (warehouse) =>
                                        warehouse.id !== sourceId
                                )
                                .map((warehouse) => ({
                                    value: warehouse.id,
                                    label:
                                        `${warehouse.code} — ${warehouse.name}`,
                                }))}
                            onChange={(event) =>
                                setValue(
                                    "destinationWarehouseId",
                                    Number(event.target.value),
                                    { shouldValidate: true }
                                )
                            }
                            error={
                                errors.destinationWarehouseId
                                    ?.message
                            }
                        />
                    </div>
                </section>

                <section className="tr-panel">
                    <div className="tr-section-header">
                        <h2>Transfer products</h2>

                        <Button
                            variant="outline"
                            size="sm"
                            disabled={
                                busy ||
                                !stockQuery.data ||
                                fields.length >=
                                availableStocks.length
                            }
                            leftIcon={<Plus size={16} />}
                            onClick={() =>
                                append({
                                    productId: 0,
                                    quantity: 1,
                                })
                            }
                        >
                            Add product
                        </Button>
                    </div>

                    {sourceId > 0 &&
                        stockQuery.isPending && (
                            <LoadingSpinner />
                        )}

                    {stockQuery.isError && (
                        <ErrorState
                            onRetry={() => {
                                void stockQuery.refetch();
                            }}
                        />
                    )}

                    {fields.map((field, index) => {
                        const productId =
                            items[index]?.productId;

                        const stock = stocks.find(
                            (row) =>
                                row.productId === productId
                        );

                        const otherProducts = items
                            .filter((_, i) => i !== index)
                            .map((item) => item.productId);

                        return (
                            <div
                                className="tr-item"
                                key={field.id}
                            >
                                <Select
                                    label="Product"
                                    placeholder="Select product"
                                    disabled={
                                        busy ||
                                        !stockQuery.data
                                    }
                                    value={productId || ""}
                                    options={availableStocks
                                        .filter(
                                            (row) =>
                                                !otherProducts.includes(
                                                    row.productId
                                                )
                                        )
                                        .map((row) => ({
                                            value: row.productId,
                                            label:
                                                `${row.productSku} — ${row.productName}`,
                                        }))}
                                    onChange={(event) =>
                                        setValue(
                                            `items.${index}.productId`,
                                            Number(event.target.value),
                                            {
                                                shouldValidate: true,
                                            }
                                        )
                                    }
                                    error={
                                        errors.items?.[index]
                                            ?.productId?.message
                                    }
                                />

                                <div className="tr-available">
                                    <span>Available</span>
                                    <strong>
                                        {stock?.quantity ?? "—"}
                                    </strong>
                                </div>

                                <Input
                                    label="Quantity"
                                    type="number"
                                    min={1}
                                    max={stock?.quantity}
                                    step={1}
                                    disabled={busy}
                                    {...register(
                                        `items.${index}.quantity`,
                                        {
                                            valueAsNumber: true,
                                        }
                                    )}
                                    error={
                                        errors.items?.[index]
                                            ?.quantity?.message
                                    }
                                />

                                <Button
                                    variant="ghost"
                                    disabled={
                                        busy ||
                                        fields.length === 1
                                    }
                                    aria-label="Remove product"
                                    onClick={() => remove(index)}
                                >
                                    <Trash2 size={18} />
                                </Button>
                            </div>
                        );
                    })}
                </section>

                <section className="tr-panel">
                    <h2>Additional information</h2>

                    <Textarea
                        label="Transfer reason"
                        placeholder="Explain why inventory is being transferred"
                        disabled={busy}
                        {...register("reason")}
                        error={errors.reason?.message}
                    />
                </section>

                <section className="tr-panel">
                    <h2>Transfer summary</h2>

                    <div className="tr-summary-grid">
                        <div>
                            <span>Source</span>
                            <strong>
                                {source?.name ?? "Not selected"}
                            </strong>
                        </div>

                        <div>
                            <span>Destination</span>
                            <strong>
                                {destination?.name ?? "Not selected"}
                            </strong>
                        </div>

                        <div>
                            <span>Selected products</span>
                            <strong>
                                {items.filter(
                                    (item) => item.productId > 0
                                ).length}
                            </strong>
                        </div>

                        <div>
                            <span>Total units</span>
                            <strong>{totalQuantity}</strong>
                        </div>
                    </div>

                    <p className="tr-note">
                        This transfer will be created as
                        PENDING. Inventory will only change
                        after completion.
                    </p>
                </section>

                <div className="tr-actions">
                    <Button
                        variant="secondary"
                        disabled={busy}
                        onClick={() =>
                            navigate("/transfers")
                        }
                    >
                        Cancel
                    </Button>

                    <Button
                        type="submit"
                        loading={busy}
                        disabled={
                            !source ||
                            !destination ||
                            !stockQuery.data ||
                            stockQuery.isError
                        }
                        leftIcon={<Send size={17} />}
                    >
                        Create transfer
                    </Button>
                </div>
            </form>
        </div>
    );
}