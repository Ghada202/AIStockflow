
import type {
    ProductRequest,
    ProductResponse,
} from "../../../types";

import type {
    ProductRow,
} from "../api/products.api";

import type {
    ProductFormValues,
} from "../schemas/product.schema";

export type ProductStatusFilter =
    | "all"
    | "active"
    | "archived"
    | "healthy"
    | "low"
    | "out";

export function hasFinancialData(
    product: ProductRow
): product is ProductResponse {
    return (
        "purchasePrice" in product &&
        "sellingPrice" in product &&
        "stockValue" in product
    );
}

export function getProductStatus(
    product: ProductRow
): string {
    if (!product.active) return "ARCHIVED";

    if (product.quantity === 0) {
        return "OUT_OF_STOCK";
    }

    if (product.quantity <= product.minStock) {
        return "LOW_STOCK";
    }

    return "IN_STOCK";
}

export function filterProducts(
    products: ProductRow[],
    search: string,
    status: ProductStatusFilter,
    categoryId: number | null
): ProductRow[] {
    const keyword = search.trim().toLowerCase();

    return products.filter((product) => {
        const searchable = [
            product.name,
            product.sku,
            product.barcode,
            product.categoryName,
        ];

        const matchesSearch = searchable.some(
            (value) =>
                (value ?? "")
                    .toLowerCase()
                    .includes(keyword)
        );

        const matchesCategory =
            categoryId === null ||
            product.categoryId === categoryId;

        const currentStatus =
            getProductStatus(product);

        const matchesStatus =
            status === "all" ||
            (status === "active" && product.active) ||
            (status === "archived" && !product.active) ||
            (status === "healthy" &&
                currentStatus === "IN_STOCK") ||
            (status === "low" &&
                currentStatus === "LOW_STOCK") ||
            (status === "out" &&
                currentStatus === "OUT_OF_STOCK");

        return (
            matchesSearch &&
            matchesCategory &&
            matchesStatus
        );
    });
}

export function toProductRequest(
    values: ProductFormValues
): ProductRequest {
    return {
        sku: values.sku,
        name: values.name,
        description: values.description || null,
        purchasePrice: values.purchasePrice,
        sellingPrice: values.sellingPrice,
        minStock: values.minStock,
        categoryId: values.categoryId,
        supplierId: values.supplierId,
        barcode: values.barcode || null,
        imageUrl: values.imageUrl || null,
    };
}

export function toProductFormValues(
    product: ProductResponse
): ProductFormValues {
    return {
        sku: product.sku,
        name: product.name,
        description: product.description ?? "",
        purchasePrice: product.purchasePrice,
        sellingPrice: product.sellingPrice,
        minStock: product.minStock,
        categoryId: product.categoryId,
        supplierId: product.supplierId ?? null,
        barcode: product.barcode ?? "",
        imageUrl: product.imageUrl ?? "",
    };
}

export function calculateMargin(
    purchasePrice: number,
    sellingPrice: number
): number {
    if (sellingPrice <= 0) return 0;

    return (
        (sellingPrice - purchasePrice) /
        sellingPrice
    ) * 100;
}
