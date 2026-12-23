import { z } from "zod";

export const stockOperationSchema = z.object({
    operation: z.enum([
        "ENTRY",
        "EXIT",
        "ADJUSTMENT",
        "MIN_STOCK",
        "ASSIGN",
    ]),

    warehouseId: z.number().int().positive(),

    productId: z.number().int().positive(),

    quantity: z.number()
        .int("Quantity must be an integer")
        .min(0, "Quantity cannot be negative")
        .max(2147483647),

    reason: z.string().trim().max(500),
}).superRefine((data, ctx) => {
    if (
        (data.operation === "ENTRY" ||
            data.operation === "EXIT") &&
        data.quantity <= 0
    ) {
        ctx.addIssue({
            code: "custom",
            path: ["quantity"],
            message: "Quantity must be greater than zero",
        });
    }

    if (
        data.operation === "ADJUSTMENT" &&
        !data.reason
    ) {
        ctx.addIssue({
            code: "custom",
            path: ["reason"],
            message: "Adjustment reason is required",
        });
    }
});

export type StockOperationValues =
    z.infer<typeof stockOperationSchema>;

export type StockOperation =
    StockOperationValues["operation"];