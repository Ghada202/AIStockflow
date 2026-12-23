/** Synthetic DTO fixtures only. No production records or credentials. */
export function makeCommercialFixtures(now = new Date("2026-12-16T12:00:00Z")) {
    const date = now.toISOString();
    const purchase = {
        id: 11, reference: "PO-QA-11", warehouseId: 1, supplierId: 2,
        createdById: 4, status: "CONFIRMED" as const,
        createdAt: date, confirmedAt: date, cancelledAt: null, version: 0,
        items: [{ id: 1, productId: 8, productName: "QA product", productSku: "QA-8",
            quantity: 5, receivedQuantity: 2, remainingQuantity: 3 }],
        totalHt: 100, totalTax: 19, totalTtc: 119,
    };
    const sale = {
        id: 22, reference: "SO-QA-22", warehouseId: 1, customerId: 3, createdById: 4,
        status: "CONFIRMED" as const, createdAt: date, confirmedAt: date, cancelledAt: null,
        version: 0, invoiceId: 33, totalHt: 200, totalTax: 38, totalTtc: 238,
        items: [],
    };
    const invoice = {
        id: 33, invoiceNumber: "INV-QA-33", salesOrderId: 22, issuedById: 4,
        issuedAt: date, currency: "TND", totalHt: 200, totalTax: 38, totalTtc: 238,
        paidAmount: 100, remainingAmount: 138, paymentStatus: "PARTIALLY_PAID" as const,
        customerSnapshot: "{}", companySnapshot: "{}", items: [],
    };
    const purchasePayment = {
        id: 44, purchaseOrderId: 11, invoiceId: null,
        amount: 30.125, method: "CASH", paidAt: date, recordedById: 4, reference: "QA payment",
    };
    const invoicePayment = {
        id: 55, invoiceId: 33, amount: 100, method: "BANK_TRANSFER", paidAt: date, recordedById: 4,
        reference: "QA customer payment",
    };
    return { purchase, sale, invoice, purchasePayment, invoicePayment };
}

export function paginated<T>(rows: T[], page = 0, size = 100) {
    const totalPages = Math.ceil(rows.length / size);
    return {
        content: rows.slice(page * size, (page + 1) * size),
        number: page, size, totalElements: rows.length, totalPages,
        first: page === 0, last: page + 1 >= totalPages, empty: rows.length === 0,
    };
}
