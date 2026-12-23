
import { z } from "zod";

export const productSchema = z.object({
    sku: z
        .string()
        .trim()
        .min(1, "SKU is required")
        .max(100, "SKU is too long"),

    name: z
        .string()
        .trim()
        .min(2, "Product name is required")
        .max(150),

    description: z
        .string()
        .trim()
        .max(1000),

    purchasePrice: z
        .number()
        .finite()
        .min(0, "Purchase price cannot be negative"),

    sellingPrice: z
        .number()
        .finite()
        .min(0, "Selling price cannot be negative"),

    minStock: z
        .number()
        .int("Minimum stock must be an integer")
        .min(0)
        .max(2147483647),

    categoryId: z
        .number()
        .int()
        .positive("Select a category"),

    supplierId: z
        .number()
        .int()
        .positive()
        .nullable(),

    barcode: z
        .string()
        .trim()
        .max(100),

    imageUrl: z
        .string()
        .trim()
        .max(500)
        .refine(
            (value) => {
                if (!value) return true;

                try {
                    const url = new URL(value);

                    return (
                        url.protocol === "https:" ||
                        url.protocol === "http:"
                    );
                } catch {
                    return false;
                }
            },
            "Enter a valid HTTP or HTTPS image URL"
        ),
});

export type ProductFormValues =
    z.infer<typeof productSchema>;

export const productDefaultValues: ProductFormValues = {
    sku: "",
    name: "",
    description: "",
    purchasePrice: 0,
    sellingPrice: 0,
    minStock: 5,
    categoryId: 0,
    supplierId: null,
    barcode: "",
    imageUrl: "",
};
