import type {
    PurchaseOrderItemRequest,
    LineAmounts,
    OrderAmounts,
} from "../../../types/commercial";

export function roundTnd(value: number): number {
    return Math.round(
        (value + Number.EPSILON) * 1000
    ) / 1000;
}

export function formatTnd(value: number): string {
    return new Intl.NumberFormat("fr-TN", {
        style: "currency",
        currency: "TND",
        minimumFractionDigits: 3,
        maximumFractionDigits: 3,
    }).format(value);
}

export function calculatePurchaseLine(
    item: PurchaseOrderItemRequest
): LineAmounts {
    const gross =
        item.quantity * item.unitPrice;

    const discount =
        gross * item.discountRate / 100;

    const lineHt = roundTnd(
        gross - discount
    );

    const lineTax = roundTnd(
        lineHt * item.taxRate / 100
    );

    const lineTtc = roundTnd(
        lineHt + lineTax
    );

    return {
        lineHt,
        lineTax,
        lineTtc,
    };
}

export function calculatePurchaseTotals(
    items: PurchaseOrderItemRequest[]
): OrderAmounts {
    const totals = items.reduce(
        (result, item) => {
            const line = calculatePurchaseLine(item);

            return {
                totalHt: result.totalHt + line.lineHt,
                totalTax: result.totalTax + line.lineTax,
                totalTtc: result.totalTtc + line.lineTtc,
            };
        },
        {
            totalHt: 0,
            totalTax: 0,
            totalTtc: 0,
        }
    );

    return {
        totalHt: roundTnd(totals.totalHt),
        totalTax: roundTnd(totals.totalTax),
        totalTtc: roundTnd(totals.totalTtc),
    };
}