import { z } from "zod";

export const warehouseSchema = z.object({
    code: z
        .string()
        .trim()
        .min(1, "Warehouse code is required")
        .max(50, "Code is too long")
        .regex(
            /^[A-Za-z0-9_-]+$/,
            "Use letters, numbers, hyphens or underscores"
        ),

    name: z
        .string()
        .trim()
        .min(2, "Warehouse name is required")
        .max(150, "Name is too long"),

    address: z
        .string()
        .trim()
        .max(255, "Address is too long"),

    city: z
        .string()
        .trim()
        .max(100, "City name is too long"),

    phone: z
        .string()
        .trim()
        .max(30, "Phone number is too long"),

    email: z
        .string()
        .trim()
        .refine(
            (value) =>
                value === "" ||
                z.string().email().safeParse(value).success,
            {
                message: "Invalid email address",
            }
        ),
});

export type WarehouseFormValues =
    z.infer<typeof warehouseSchema>;

export const warehouseDefaultValues: WarehouseFormValues = {
    code: "",
    name: "",
    address: "",
    city: "",
    phone: "",
    email: "",
};
