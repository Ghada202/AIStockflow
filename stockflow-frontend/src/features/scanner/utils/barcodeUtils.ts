
export function normalizeBarcode(value: string): string {
    return value.trim();
}

export function isValidBarcode(value: string): boolean {
    const barcode = normalizeBarcode(value);

    return (
        barcode.length > 0 &&
        barcode.length <= 100 &&
        !/[\x00-\x1F\x7F]/.test(barcode)
    );
}

export function findExactBarcode<
    T extends { barcode?: string | null }
>(
    products: T[],
    barcode: string
): T | undefined {
    const normalized = normalizeBarcode(barcode);

    if (!isValidBarcode(normalized)) {
        return undefined;
    }

    return products.find(
        (product) =>
            product.barcode != null &&
            normalizeBarcode(product.barcode) === normalized
    );
}

export function canExitStock(
    quantity: number,
    availableStock: number
): boolean {
    return (
        Number.isSafeInteger(quantity) &&
        quantity > 0 &&
        Number.isSafeInteger(availableStock) &&
        quantity <= availableStock
    );
}
