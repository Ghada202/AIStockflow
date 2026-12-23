import type {
    CommittedPurchase, DashboardPeriod, FinancialKpis, InvoiceSummary,
    OperationalKpis, PeriodMonths, PurchaseDetail, PurchaseSummary, SaleManagement,
    SaleSummary, SupplierKpis, SupplierPayment, WireMoney,
} from "./dashboardTypes";

const monthFormatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Tunis", year: "numeric", month: "2-digit",
});
const labelFormatter = new Intl.DateTimeFormat("en", {
    month: "short", year: "2-digit", timeZone: "UTC",
});
const wholeFormatter = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

/** A calendar month in Tunisia, independent of the browser time zone. */
export function monthKey(value: string | Date): string {
    const date = typeof value === "string" ? new Date(value) : value;
    if (!Number.isFinite(date.getTime())) throw new Error("Invalid document date.");
    const parts = monthFormatter.formatToParts(date);
    const year = parts.find(part => part.type === "year")?.value;
    const month = parts.find(part => part.type === "month")?.value;
    if (!year || !month) throw new Error("Cannot determine the document month.");
    return `${year}-${month}`;
}

export function makePeriod(months: PeriodMonths, now = new Date()): DashboardPeriod {
    const [yearText, monthText] = monthKey(now).split("-");
    const year = Number(yearText);
    const month = Number(monthText);
    const keys: string[] = [];
    for (let offset = months - 1; offset >= 0; offset -= 1) {
        const date = new Date(Date.UTC(year, month - 1 - offset, 1));
        keys.push(`${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`);
    }
    return {
        months: keys,
        startMonth: keys[0] ?? "",
        endMonth: keys[keys.length - 1] ?? "",
    };
}

export function monthLabel(key: string): string {
    return labelFormatter.format(new Date(`${key}-01T00:00:00Z`));
}

export function isInPeriod(value: string | null, period: DashboardPeriod): boolean {
    if (value === null) return false;
    const key = monthKey(value);
    return key >= period.startMonth && key <= period.endMonth;
}

/**
 * TND has three minor-unit decimals. Reject values that cannot be safely
 * represented as millimes rather than silently overflowing or rounding.
 * The current Jackson API emits JSON numbers; numeric values above 1e12
 * TND are rejected because JSON number parsing may already lose precision.
 */
export function toMillimes(value: WireMoney): number {
    if (typeof value === "number" && (!Number.isFinite(value) || Math.abs(value) > 1e12)) {
        throw new Error("A financial amount exceeds the safe numeric range.");
    }
    const match = /^(-?)(\d+)(?:\.(\d{1,3}))?$/.exec(String(value));
    if (!match) throw new Error("Invalid monetary amount (expected up to three decimals).");
    const integer = Number(match[2]);
    const fraction = Number((match[3] ?? "").padEnd(3, "0"));
    const scaled = integer * 1000 + fraction;
    if (!Number.isSafeInteger(scaled)) throw new Error("Financial amount exceeds the safe range.");
    return match[1] === "-" ? -scaled : scaled;
}

export function addMoney(a: number, b: number): number {
    const result = a + b;
    if (!Number.isSafeInteger(result)) throw new Error("Financial total exceeds the safe range.");
    return result;
}

function positiveMoney(value: WireMoney): number {
    const result = toMillimes(value);
    if (result < 0) throw new Error("A nonnegative monetary amount was expected.");
    return result;
}

export function formatTnd(millimes: number): string {
    if (!Number.isSafeInteger(millimes)) return "Unavailable";
    const absolute = Math.abs(millimes);
    const whole = Math.floor(absolute / 1000);
    const fraction = String(absolute % 1000).padStart(3, "0");
    return `${millimes < 0 ? "-" : ""}${wholeFormatter.format(whole)}.${fraction} TND`;
}

export function isCommitted(purchase: PurchaseSummary): boolean {
    return purchase.status === "CONFIRMED" || purchase.status === "PARTIALLY_RECEIVED" ||
        purchase.status === "RECEIVED";
}

export function calculateOperations(
    purchases: PurchaseSummary[], sales: SaleSummary[], invoices: InvoiceSummary[],
    period: DashboardPeriod,
): OperationalKpis {
    const monthly = period.months.map(month => ({
        month, purchaseOrders: 0, salesOrders: 0, invoiceCount: 0,
    }));
    const buckets = new Map(monthly.map(bucket => [bucket.month, bucket]));
    const result: OperationalKpis = {
        purchaseOrders: 0, pendingReceipts: 0, receivedOrders: 0,
        salesOrders: 0, confirmedSales: 0, draftSales: 0,
        invoices: 0, unpaidInvoices: 0, partiallyPaidInvoices: 0, paidInvoices: 0,
        monthly,
    };

    for (const purchase of purchases) {
        const bucket = buckets.get(monthKey(purchase.createdAt));
        if (!bucket) continue;
        bucket.purchaseOrders += 1;
        result.purchaseOrders += 1;
        if (purchase.status === "CONFIRMED" || purchase.status === "PARTIALLY_RECEIVED") result.pendingReceipts += 1;
        if (purchase.status === "RECEIVED") result.receivedOrders += 1;
    }

    for (const sale of sales) {
        const bucket = buckets.get(monthKey(sale.createdAt));
        if (!bucket) continue;
        bucket.salesOrders += 1;
        result.salesOrders += 1;
        if (sale.status === "CONFIRMED") result.confirmedSales += 1;
        if (sale.status === "DRAFT") result.draftSales += 1;
    }

    for (const invoice of invoices) {
        const bucket = buckets.get(monthKey(invoice.issuedAt));
        if (!bucket) continue;
        bucket.invoiceCount += 1;
        result.invoices += 1;
        if (invoice.paymentStatus === "UNPAID") result.unpaidInvoices += 1;
        if (invoice.paymentStatus === "PARTIALLY_PAID") result.partiallyPaidInvoices += 1;
        if (invoice.paymentStatus === "PAID") result.paidInvoices += 1;
    }

    return result;
}

export function calculateFinance(
    purchases: PurchaseDetail[], sales: SaleManagement[], invoices: InvoiceSummary[],
    period: DashboardPeriod,
): FinancialKpis {
    const monthly = period.months.map(month => ({
        month, invoicedTtc: 0, purchaseCommitmentsTtc: 0,
    }));
    const buckets = new Map(monthly.map(bucket => [bucket.month, bucket]));
    const finance: FinancialKpis = {
        invoicedHt: 0, invoicedTtc: 0, customerPaid: 0, customerOutstanding: 0,
        purchaseCommitments: 0, grossProfit: 0, grossProfitMissing: 0, committedPurchases: [], monthly,
    };

    for (const invoice of invoices) {
        if (!isInPeriod(invoice.issuedAt, period)) continue;
        if (invoice.currency !== "TND") throw new Error("Unexpected invoice currency.");
        const ht = positiveMoney(invoice.totalHt);
        const ttc = positiveMoney(invoice.totalTtc);
        const paid = positiveMoney(invoice.paidAmount);
        const remaining = positiveMoney(invoice.remainingAmount);
        if (addMoney(paid, remaining) !== ttc) throw new Error("Invoice balance is inconsistent. Refresh the dashboard.");
        finance.invoicedHt = addMoney(finance.invoicedHt, ht);
        finance.invoicedTtc = addMoney(finance.invoicedTtc, ttc);
        finance.customerPaid = addMoney(finance.customerPaid, paid);
        finance.customerOutstanding = addMoney(finance.customerOutstanding, remaining);
        const bucket = buckets.get(monthKey(invoice.issuedAt));
        if (bucket) bucket.invoicedTtc = addMoney(bucket.invoicedTtc, ttc);
    }

    for (const purchase of purchases) {
        if (!isCommitted(purchase) || !isInPeriod(purchase.confirmedAt, period)) continue;
        const total = positiveMoney(purchase.totalTtc);
        finance.purchaseCommitments = addMoney(finance.purchaseCommitments, total);
        finance.committedPurchases.push({ id: purchase.id, totalMillimes: total });
        if (purchase.confirmedAt) {
            const bucket = buckets.get(monthKey(purchase.confirmedAt));
            if (bucket) bucket.purchaseCommitmentsTtc = addMoney(bucket.purchaseCommitmentsTtc, total);
        }
    }

    let knownGrossProfit = 0;
    for (const entry of sales) {
        if (entry.sale.status !== "CONFIRMED" || !isInPeriod(entry.sale.confirmedAt, period)) continue;
        if (entry.grossProfit === null) {
            finance.grossProfitMissing += 1;
        } else {
            knownGrossProfit = addMoney(knownGrossProfit, toMillimes(entry.grossProfit));
        }
    }
    finance.grossProfit = finance.grossProfitMissing > 0 ? null : knownGrossProfit;

    return finance;
}

/** Aggregate complete supplier payment histories, once per purchase. */
export function calculateSupplierBalances(
    purchases: CommittedPurchase[], histories: Map<number, SupplierPayment[]>,
): SupplierKpis {
    let paid = 0;
    let outstanding = 0;
    for (const purchase of purchases) {
        const history = histories.get(purchase.id);
        if (!history) throw new Error("Missing supplier payment history.");
        let purchasePaid = 0;
        const used = new Set<number>();
        for (const payment of history) {
            if (payment.purchaseOrderId !== purchase.id || used.has(payment.id)) {
                throw new Error("Inconsistent supplier payment history.");
            }
            used.add(payment.id);
            purchasePaid = addMoney(purchasePaid, positiveMoney(payment.amount));
        }
        if (purchasePaid > purchase.totalMillimes) {
            throw new Error("Supplier balance is inconsistent. Refresh the dashboard.");
        }
        paid = addMoney(paid, purchasePaid);
        outstanding = addMoney(outstanding, purchase.totalMillimes - purchasePaid);
    }
    return { paid, outstanding, purchaseCount: purchases.length };
}
