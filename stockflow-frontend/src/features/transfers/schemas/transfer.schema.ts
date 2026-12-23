import { z } from "zod";

export const transferItemSchema = z.object({
    productId: z.number()
        .int()
        .positive("Select a product"),

    quantity: z.number()
        .int("Quantity must be an integer")
        .positive("Quantity must be greater than zero")
        .max(2147483647),
});

export const transferSchema = z.object({
    sourceWarehouseId: z.number()
        .int()
        .positive("Select a source warehouse"),

    destinationWarehouseId: z.number()
        .int()
        .positive("Select a destination warehouse"),

    reason: z.string()
        .trim()
        .max(500),

    items: z.array(transferItemSchema)
        .min(1, "Add at least one product"),
}).superRefine((data, ctx) => {
    if (
        data.sourceWarehouseId ===
        data.destinationWarehouseId
    ) {
        ctx.addIssue({
            code: "custom",
            path: ["destinationWarehouseId"],
            message:
                "Source and destination must be different",
        });
    }

    const products = new Set<number>();

    data.items.forEach((item, index) => {
        if (products.has(item.productId)) {
            ctx.addIssue({
                code: "custom",
                path: ["items", index, "productId"],
                message: "Duplicate product",
            });
        }

        products.add(item.productId);
    });
});

export type TransferFormValues =
    z.infer<typeof transferSchema>;