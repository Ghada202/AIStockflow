import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Save, LoaderCircle } from "lucide-react";

import {
    warehouseSchema,
    warehouseDefaultValues,
    type WarehouseFormValues,
} from "../schemas/warehouse.schema";

import type {
    WarehouseRequest,
} from "../../../types/warehouse.types";

interface WarehouseFormProps {
    initialValues?: WarehouseFormValues;
    loading?: boolean;
    submitLabel?: string;
    onSubmit: (request: WarehouseRequest) => Promise<void>;
    onCancel: () => void;
}

export default function WarehouseForm({
                                          initialValues = warehouseDefaultValues,
                                          loading = false,
                                          submitLabel = "Save warehouse",
                                          onSubmit,
                                          onCancel,
                                      }: WarehouseFormProps) {
    const {
        register,
        handleSubmit,
        formState: { errors, isSubmitting },
    } = useForm<WarehouseFormValues>({
        resolver: zodResolver(warehouseSchema),
        defaultValues: initialValues,
    });

    const busy = loading || isSubmitting;

    const submit = async (
        values: WarehouseFormValues
    ) => {
        try {
            await onSubmit({
                code: values.code.toUpperCase(),
                name: values.name,
                address: values.address || null,
                city: values.city || null,
                phone: values.phone || null,
                email: values.email || null,
            });
        } catch {
            // Mutation hook displays the API error.
        }
    };

    return (
        <form
            className="wh-form"
            onSubmit={handleSubmit(submit)}
            noValidate
        >
            <fieldset disabled={busy}>
                <div className="wh-form-grid">
                    <label>
                        Warehouse code *
                        <input
                            {...register("code")}
                            placeholder="WH-001"
                        />
                        <small>{errors.code?.message}</small>
                    </label>

                    <label>
                        Warehouse name *
                        <input
                            {...register("name")}
                            placeholder="Tunis Central"
                        />
                        <small>{errors.name?.message}</small>
                    </label>

                    <label>
                        City
                        <input
                            {...register("city")}
                            placeholder="Tunis"
                        />
                        <small>{errors.city?.message}</small>
                    </label>

                    <label>
                        Phone
                        <input
                            type="tel"
                            {...register("phone")}
                            placeholder="+216 XX XXX XXX"
                        />
                        <small>{errors.phone?.message}</small>
                    </label>

                    <label className="wh-full">
                        Email
                        <input
                            type="email"
                            {...register("email")}
                            placeholder="warehouse@example.com"
                        />
                        <small>{errors.email?.message}</small>
                    </label>

                    <label className="wh-full">
                        Address
                        <textarea
                            {...register("address")}
                            rows={4}
                            placeholder="Warehouse address"
                        />
                        <small>{errors.address?.message}</small>
                    </label>
                </div>
            </fieldset>

            <div className="wh-actions">
                <button
                    type="button"
                    className="wh-button"
                    onClick={onCancel}
                    disabled={busy}
                >
                    Cancel
                </button>

                <button
                    type="submit"
                    className="wh-button wh-primary"
                    disabled={busy}
                >
                    {busy ? (
                        <LoaderCircle
                            size={17}
                            className="dv5-spin"
                        />
                    ) : (
                        <Save size={17} />
                    )}

                    {busy ? "Saving..." : submitLabel}
                </button>
            </div>
        </form>
    );
}