
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { Package, Save } from "lucide-react";

import { useAuth } from "../../../context/Auth";

import Button from "../../../components/ui/Button";
import Input from "../../../components/ui/Input";
import Select from "../../../components/ui/Select";
import Textarea from "../../../components/ui/Textarea";
import LoadingSpinner from "../../../components/ui/LoadingSpinner";
import ErrorState from "../../../components/ui/ErrorState";

import type { ProductRequest } from "../../../types";

import {
    productSchema,
    productDefaultValues,
    type ProductFormValues,
} from "../schemas/product.schema";

import {
    useProductCategories,
    useProductSuppliers,
} from "../hooks/useProducts";

import {
    toProductRequest,
    calculateMargin,
} from "../utils/productUtils";

import {
    formatCurrency,
} from "../../dashboard/utils/formatters";

interface Props {
    initialValues?: ProductFormValues;
    loading?: boolean;
    submitLabel?: string;
    onCancel: () => void;
    onSubmit: (request: ProductRequest) => Promise<void>;
}

export default function ProductForm({
                                        initialValues = productDefaultValues,
                                        loading = false,
                                        submitLabel = "Save product",
                                        onCancel,
                                        onSubmit,
                                    }: Props) {
    const { user } = useAuth();

    const categories = useProductCategories(user?.role);
    const suppliers = useProductSuppliers(user?.role);

    const {
        register,
        handleSubmit,
        watch,
        formState: { errors, isSubmitting },
    } = useForm<ProductFormValues>({
        resolver: zodResolver(productSchema),
        defaultValues: initialValues,
    });

    const purchasePrice = watch("purchasePrice");
    const sellingPrice = watch("sellingPrice");

    const busy = loading || isSubmitting;

    async function submit(values: ProductFormValues) {
        try {
            await onSubmit(toProductRequest(values));
        } catch {
            // Mutation hook displays the error.
        }
    }

    if (categories.isLoading || suppliers.isLoading) {
        return <LoadingSpinner message="Loading form options..." />;
    }

    if (categories.isError || suppliers.isError) {
        return (
            <ErrorState
                message="Unable to load categories or suppliers."
                onRetry={() => {
                    void categories.refetch();
                    void suppliers.refetch();
                }}
            />
        );
    }

    const categoryOptions = (categories.data ?? []).map(
        (category) => ({
            value: category.id,
            label: category.name,
        })
    );

    const supplierOptions = [
        { value: "", label: "No supplier" },
        ...(suppliers.data ?? []).map((supplier) => ({
            value: supplier.id,
            label: supplier.name,
        })),
    ];

    const validPrices =
        Number.isFinite(purchasePrice) &&
        Number.isFinite(sellingPrice);

    return (
        <form
            className="pd-form"
            onSubmit={handleSubmit(submit)}
            noValidate
        >
            <fieldset disabled={busy}>
                <section className="pd-panel">
                    <h2>
                        <Package size={20} />
                        General information
                    </h2>

                    <div className="pd-form-grid">
                        <Input
                            label="Product SKU"
                            placeholder="PRD-001"
                            error={errors.sku?.message}
                            {...register("sku")}
                        />

                        <Input
                            label="Product name"
                            placeholder="Product name"
                            error={errors.name?.message}
                            {...register("name")}
                        />

                        <Select
                            label="Category"
                            placeholder="Select category"
                            options={categoryOptions}
                            error={errors.categoryId?.message}
                            {...register("categoryId", {
                                valueAsNumber: true,
                            })}
                        />

                        <Select
                            label="Supplier"
                            options={supplierOptions}
                            error={errors.supplierId?.message}
                            {...register("supplierId", {
                                setValueAs: (value) =>
                                    value === "" || value == null
                                        ? null
                                        : Number(value),
                            })}
                        />

                        <Input
                            label="Barcode"
                            placeholder="Enter or scan barcode"
                            error={errors.barcode?.message}
                            {...register("barcode")}
                        />

                        <Input
                            label="Image URL"
                            placeholder="https://..."
                            error={errors.imageUrl?.message}
                            {...register("imageUrl")}
                        />
                    </div>

                    <Textarea
                        label="Description"
                        rows={4}
                        error={errors.description?.message}
                        {...register("description")}
                    />
                </section>

                <section className="pd-panel">
                    <h2>Pricing and inventory configuration</h2>

                    <div className="pd-form-grid">
                        <Input
                            label="Purchase price (TND)"
                            type="number"
                            min={0}
                            step="0.001"
                            error={errors.purchasePrice?.message}
                            {...register("purchasePrice", {
                                valueAsNumber: true,
                            })}
                        />

                        <Input
                            label="Selling price (TND)"
                            type="number"
                            min={0}
                            step="0.001"
                            error={errors.sellingPrice?.message}
                            {...register("sellingPrice", {
                                valueAsNumber: true,
                            })}
                        />

                        <Input
                            label="Minimum stock"
                            type="number"
                            min={0}
                            step={1}
                            error={errors.minStock?.message}
                            {...register("minStock", {
                                valueAsNumber: true,
                            })}
                        />
                    </div>

                    {validPrices && (
                        <div className="pd-margin">
                            <div>
                                <span>Unit gross profit</span>
                                <strong>
                                    {formatCurrency(
                                        sellingPrice - purchasePrice
                                    )}
                                </strong>
                            </div>

                            <div>
                                <span>Gross margin</span>
                                <strong>
                                    {calculateMargin(
                                        purchasePrice,
                                        sellingPrice
                                    ).toFixed(2)}%
                                </strong>
                            </div>
                        </div>
                    )}

                    <p className="pd-help">
                        Physical quantities are managed through
                        warehouse stock operations.
                    </p>
                </section>
            </fieldset>

            <div className="pd-actions">
                <Button
                    type="button"
                    variant="secondary"
                    disabled={busy}
                    onClick={onCancel}
                >
                    Cancel
                </Button>

                <Button
                    type="submit"
                    loading={busy}
                    disabled={busy}
                    leftIcon={<Save size={17} />}
                >
                    {submitLabel}
                </Button>
            </div>
        </form>
    );
}
