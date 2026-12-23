
import {
    describe,
    it,
    expect,
} from "vitest";

import {
    productSchema,
    productDefaultValues,
} from "./product.schema";

import {
    calculateMargin,
    toProductRequest,
    getProductStatus,
    filterProducts,
} from "../utils/productUtils";

import type {
    ProductSummary,
} from "../api/products.api";

const validProduct = {
    ...productDefaultValues,
    sku: "PRD-001",
    name: "Test product",
    categoryId: 1,
    purchasePrice: 100,
    sellingPrice: 150,
};

const product: ProductSummary = {
    id: 1,
    sku: "PRD-001",
    name: "Test product",
    description: null,
    barcode: "001234567890",
    imageUrl: null,
    categoryId: 1,
    categoryName: "Electronics",
    quantity: 20,
    minStock: 5,
    stockStatus: "IN_STOCK",
    active: true,
};

describe("Product schema", () => {
    it("accepts a valid product", () => {
        expect(
            productSchema.safeParse(validProduct).success
        ).toBe(true);
    });

    it("rejects an empty SKU", () => {
        expect(
            productSchema.safeParse({
                ...validProduct,
                sku: "",
            }).success
        ).toBe(false);
    });

    it("rejects a negative purchase price", () => {
        expect(
            productSchema.safeParse({
                ...validProduct,
                purchasePrice: -10,
            }).success
        ).toBe(false);
    });

    it("rejects a negative selling price", () => {
        expect(
            productSchema.safeParse({
                ...validProduct,
                sellingPrice: -1,
            }).success
        ).toBe(false);
    });

    it("rejects fractional minimum stock", () => {
        expect(
            productSchema.safeParse({
                ...validProduct,
                minStock: 1.5,
            }).success
        ).toBe(false);
    });

    it("requires a valid category", () => {
        expect(
            productSchema.safeParse({
                ...validProduct,
                categoryId: 0,
            }).success
        ).toBe(false);
    });

    it("preserves leading barcode zeros", () => {
        const result = productSchema.parse({
            ...validProduct,
            barcode: "001234567890",
        });

        expect(result.barcode).toBe("001234567890");
    });

    it("rejects unsafe image URL protocols", () => {
        expect(
            productSchema.safeParse({
                ...validProduct,
                imageUrl: "javascript:alert(1)",
            }).success
        ).toBe(false);
    });

    it("converts empty optional fields to null", () => {
        const request = toProductRequest(validProduct);

        expect(request.description).toBeNull();
        expect(request.barcode).toBeNull();
        expect(request.imageUrl).toBeNull();
    });
});

describe("Product utilities", () => {
    it("calculates gross margin", () => {
        expect(
            calculateMargin(100, 150)
        ).toBeCloseTo(33.3333, 3);
    });

    it("handles zero selling price", () => {
        expect(calculateMargin(100, 0)).toBe(0);
    });

    it("detects out of stock products", () => {
        expect(
            getProductStatus({
                ...product,
                quantity: 0,
            })
        ).toBe("OUT_OF_STOCK");
    });

    it("detects low stock products", () => {
        expect(
            getProductStatus({
                ...product,
                quantity: 5,
            })
        ).toBe("LOW_STOCK");
    });

    it("detects archived products", () => {
        expect(
            getProductStatus({
                ...product,
                active: false,
            })
        ).toBe("ARCHIVED");
    });

    it("searches by barcode", () => {
        expect(
            filterProducts(
                [product],
                "001234567890",
                "all",
                null
            )
        ).toHaveLength(1);
    });

    it("filters by category", () => {
        expect(
            filterProducts(
                [product],
                "",
                "all",
                2
            )
        ).toHaveLength(0);
    });

    it("filters by stock status", () => {
        expect(
            filterProducts(
                [product],
                "",
                "out",
                null
            )
        ).toHaveLength(0);
    });
});
