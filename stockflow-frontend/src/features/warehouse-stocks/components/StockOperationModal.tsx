import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import {
    Modal,
    Button,
    Input,
    Textarea,
} from "../../../components/ui";

import {
    stockOperationSchema,
    type StockOperationValues,
    type StockOperation,
} from "../schemas/stock.schema";

import { useStockOperation } from "../hooks/useWarehouseStocks";

interface Props {
    operation: StockOperation;
    warehouseId: number;
    productId: number;
    productName: string;
    currentQuantity: number;
    currentMinStock: number;
    onClose: () => void;
}

const titles: Record<StockOperation, string> = {
    ENTRY: "Stock entry",
    EXIT: "Stock exit",
    ADJUSTMENT: "Stock adjustment",
    MIN_STOCK: "Minimum stock configuration",
    ASSIGN: "Assign product to warehouse",
};

export default function StockOperationModal({
                                                operation,
                                                warehouseId,
                                                productId,
                                                productName,
                                                currentQuantity,
                                                currentMinStock,
                                                onClose,
                                            }: Props) {
    const mutation = useStockOperation();

    const {
        register,
        handleSubmit,
        watch,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<StockOperationValues>({
        resolver: zodResolver(stockOperationSchema),

        defaultValues: {
            operation,
            warehouseId,
            productId,

            quantity:
                operation === "ADJUSTMENT"
                    ? currentQuantity
                    : operation === "MIN_STOCK"
                        ? currentMinStock
                        : operation === "ASSIGN"
                            ? 0
                            : 1,

            reason: "",
        },
    });

    const quantity = watch("quantity");

    const busy =
        mutation.isPending || isSubmitting;

    const isThreshold =
        operation === "MIN_STOCK" ||
        operation === "ASSIGN";

    const projectedQuantity =
        operation === "ENTRY"
            ? currentQuantity + quantity
            : operation === "EXIT"
                ? currentQuantity - quantity
                : operation === "ADJUSTMENT"
                    ? quantity
                    : currentQuantity;

    const submit = async (
        values: StockOperationValues
    ) => {
        if (
            operation === "EXIT" &&
            values.quantity > currentQuantity
        ) {
            setError("quantity", {
                message: "Insufficient available stock",
            });

            return;
        }

        try {
            await mutation.mutateAsync(values);
            onClose();
        } catch {
            // The mutation displays the API error.
        }
    };

    return (
        <Modal
            open
            title={titles[operation]}
            description={productName}
            onClose={onClose}
            busy={busy}
            size="md"
            closeOnBackdrop={false}
        >
            <form
                className="ws-operation-form"
                onSubmit={handleSubmit(submit)}
                noValidate
            >
                <div className="ws-current-stock">
                    <span>Current stock</span>
                    <strong>
                        {currentQuantity} units
                    </strong>
                </div>

                <Input
                    label={
                        isThreshold
                            ? "Minimum stock"
                            : operation === "ADJUSTMENT"
                                ? "Target quantity"
                                : "Quantity"
                    }
                    type="number"
                    min={
                        operation === "ENTRY" ||
                        operation === "EXIT"
                            ? 1
                            : 0
                    }
                    step={1}
                    required
                    disabled={busy}
                    {...register("quantity", {
                        valueAsNumber: true,
                    })}
                    error={errors.quantity?.message}
                />

                {!isThreshold && (
                    <Textarea
                        label="Reason"
                        required={
                            operation === "ADJUSTMENT"
                        }
                        disabled={busy}
                        placeholder="Explain this stock operation"
                        {...register("reason")}
                        error={errors.reason?.message}
                    />
                )}

                {!isThreshold &&
                    Number.isFinite(projectedQuantity) && (
                        <div className="ws-current-stock">
                            <span>Estimated final stock</span>

                            <strong>
                                {projectedQuantity < 0
                                    ? "Insufficient stock"
                                    : `${projectedQuantity} units`}
                            </strong>
                        </div>
                    )}

                <div className="ws-actions">
                    <Button
                        variant="secondary"
                        disabled={busy}
                        onClick={onClose}
                    >
                        Cancel
                    </Button>

                    <Button
                        type="submit"
                        loading={busy}
                        variant={
                            operation === "EXIT"
                                ? "danger"
                                : "primary"
                        }
                    >
                        Confirm
                    </Button>
                </div>
            </form>
        </Modal>
    );
}