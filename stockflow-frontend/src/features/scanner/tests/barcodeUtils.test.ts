
import {
    describe,
    it,
    expect,
} from "vitest";

import {
    normalizeBarcode,
    isValidBarcode,
    findExactBarcode,
    canExitStock,
} from "../utils/barcodeUtils";

describe("Barcode utilities", () => {
    it("trims barcode whitespace", () => {
        expect(
            normalizeBarcode(" 6191234567890 ")
        ).toBe("6191234567890");
    });

    it("preserves leading zeros", () => {
        expect(
            normalizeBarcode("001234567890")
        ).toBe("001234567890");
    });

    it("accepts numeric barcodes", () => {
        expect(
            isValidBarcode("6191234567890")
        ).toBe(true);
    });

    it("accepts alphanumeric barcodes", () => {
        expect(
            isValidBarcode("PRD-ABC-001")
        ).toBe(true);
    });

    it("rejects empty barcodes", () => {
        expect(isValidBarcode("")).toBe(false);
    });

    it("rejects whitespace-only barcodes", () => {
        expect(isValidBarcode("   ")).toBe(false);
    });

    it("rejects excessively long barcodes", () => {
        expect(
            isValidBarcode("A".repeat(101))
        ).toBe(false);
    });

    it("rejects embedded control characters", () => {
        expect(
            isValidBarcode("123\n456")
        ).toBe(false);
    });

    it("finds an exact barcode match", () => {
        const products = [
            { id: 1, barcode: "123456" },
            { id: 2, barcode: "654321" },
        ];

        expect(
            findExactBarcode(products, "654321")?.id
        ).toBe(2);
    });

    it("rejects partial barcode matches", () => {
        const products = [
            { id: 1, barcode: "123456" },
        ];

        expect(
            findExactBarcode(products, "123")
        ).toBeUndefined();
    });

    it("handles products without barcodes", () => {
        const products = [
            { id: 1, barcode: null },
        ];

        expect(
            findExactBarcode(products, "123")
        ).toBeUndefined();
    });

    it("accepts a valid stock exit", () => {
        expect(canExitStock(10, 50)).toBe(true);
    });

    it("rejects insufficient stock", () => {
        expect(canExitStock(60, 50)).toBe(false);
    });

    it("rejects zero and negative quantities", () => {
        expect(canExitStock(0, 50)).toBe(false);
        expect(canExitStock(-5, 50)).toBe(false);
    });

    it("rejects fractional quantities", () => {
        expect(canExitStock(1.5, 50)).toBe(false);
    });
});