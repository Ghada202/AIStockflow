import { addMoney, calculateFinance, formatTnd, isCommitted, toMillimes } from "../../commercial-dashboard/utils/dashboardMetrics";
import type {
    InvoiceReportDetail, PaymentReportDetail, PurchaseReportDetail, PurchaseReportSummary,
    ReportColumn, ReportFilters, ReportKind, ReportResult, ReportRow, SaleReportManagement, SaleReportSummary,
} from "./reportTypes";
import { localDate, monthsBetween, withinDates } from "./reportFilters";

const text = (key: string, label: string): ReportColumn => ({ key, label, kind: "text" });
const integer = (key: string, label: string, total = false): ReportColumn => ({ key, label, kind: "integer", total });
const money = (key: string, label: string): ReportColumn => ({ key, label: `${label} (TND)`, kind: "money", total: true });

function safeInt(value: number): number {
    if (!Number.isSafeInteger(value) || value < 0) throw new Error("Unexpected integer quantity or ID.");
    return value;
}

function report(
    kind: ReportKind, columns: ReportColumn[], rows: ReportRow[], description: string,
): ReportResult {
    if (rows.length > 10000) throw new Error("Report limit reached (10,000 rows). Narrow the filters.");
    return { kind, columns, rows, description, loadedAt: new Date().toISOString() };
}

const orderColumns = [
    integer("id", "ID"), text("reference", "Reference"), text("created", "Created"),
    text("status", "Status"), integer("warehouse", "Warehouse ID"),
];

const amountColumns = [money("ht", "Total HT"), money("tax", "Tax"), money("ttc", "Total TTC")];

export function buildPurchaseReport(
    data: (PurchaseReportSummary | PurchaseReportDetail)[], filters: ReportFilters, finance: boolean,
): ReportResult {
    const rows: ReportRow[] = data
        .filter(item => withinDates(item.createdAt, filters) && (!filters.status || item.status === filters.status))
        .map(item => {
            const cells: ReportRow["cells"] = {
                id: safeInt(item.id), reference: item.reference, created: localDate(item.createdAt),
                status: item.status, warehouse: safeInt(item.warehouseId), supplier: safeInt(item.supplierId),
                ordered: item.items.reduce((sum, line) => safeInt(sum + safeInt(line.quantity)), 0),
                received: item.items.reduce((sum, line) => safeInt(sum + safeInt(line.receivedQuantity)), 0),
                remaining: item.items.reduce((sum, line) => safeInt(sum + safeInt(line.remainingQuantity)), 0),
            };
            if (finance) {
                if (!("totalTtc" in item)) throw new Error("Missing authorized purchase amounts.");
                cells.ht = toMillimes(item.totalHt);
                cells.tax = toMillimes(item.totalTax);
                cells.ttc = toMillimes(item.totalTtc);
            }
            return { id: String(item.id), cells };
        });
    return report("PURCHASES", [
        ...orderColumns, integer("supplier", "Supplier ID"), integer("ordered", "Ordered units", true),
        integer("received", "Received units", true), integer("remaining", "Remaining units", true),
        ...(finance ? amountColumns : []),
    ], rows, "Purchase orders by creation date and current status. Totals include the displayed statuses; they are not accounting expenses.");
}

export function buildSalesReport(
    sales: SaleReportSummary[], managed: SaleReportManagement[] | null, filters: ReportFilters, finance: boolean,
): ReportResult {
    const marginById = new Map(managed?.map(row => [row.sale.id, row.grossProfit]) ?? []);
    const rows: ReportRow[] = sales
        .filter(item => withinDates(item.createdAt, filters) && (!filters.status || item.status === filters.status))
        .map(item => {
            const cells: ReportRow["cells"] = {
                id: safeInt(item.id), reference: item.reference, created: localDate(item.createdAt), status: item.status,
                warehouse: safeInt(item.warehouseId), customer: safeInt(item.customerId),
                invoice: item.invoiceId == null ? null : safeInt(item.invoiceId),
            };
            if (finance) {
                cells.ht = toMillimes(item.totalHt);
                cells.tax = toMillimes(item.totalTax);
                cells.ttc = toMillimes(item.totalTtc);
                const grossProfit = marginById.get(item.id);
                cells.profit = item.status === "CONFIRMED" && grossProfit != null
                    ? toMillimes(grossProfit) : null;
            }
            return { id: String(item.id), cells };
        });
    return report("SALES", [
        ...orderColumns, integer("customer", "Customer ID"), integer("invoice", "Invoice ID"),
        ...(finance ? [...amountColumns, money("profit", "Gross profit")] : []),
    ], rows, "Sales orders by creation date. Gross profit is available only for confirmed sales with known historical costs.");
}

export function buildInvoiceReport(data: InvoiceReportDetail[], filters: ReportFilters, finance: boolean): ReportResult {
    const rows: ReportRow[] = data
        .filter(item => withinDates(item.issuedAt, filters) && (!filters.status || item.paymentStatus === filters.status))
        .map(item => {
            const cells: ReportRow["cells"] = {
                id: safeInt(item.id), number: item.invoiceNumber, issued: localDate(item.issuedAt),
                sale: safeInt(item.salesOrderId), status: item.paymentStatus,
            };
            if (finance) {
                if (item.currency !== "TND") throw new Error("Unexpected invoice currency.");
                cells.ht = toMillimes(item.totalHt);
                cells.tax = toMillimes(item.totalTax);
                const ttc = toMillimes(item.totalTtc);
                const paid = toMillimes(item.paidAmount);
                const remaining = toMillimes(item.remainingAmount);
                if (paid < 0 || remaining < 0 || addMoney(paid, remaining) !== ttc) throw new Error("Inconsistent invoice balance. Refresh the report.");
                cells.ttc = ttc;
                cells.paid = paid;
                cells.remaining = remaining;
            }
            return { id: String(item.id), cells };
        });
    return report("INVOICES", [
        integer("id", "ID"), text("number", "Invoice number"), text("issued", "Issued"),
        integer("sale", "Sale ID"), text("status", "Payment status"),
        ...(finance ? [...amountColumns, money("paid", "Paid"), money("remaining", "Outstanding")] : []),
    ], rows, "Invoices by issue date. Paid and remaining amounts are current balances, not cash flow within the selected dates.");
}

export function buildPaymentReport(
    data: PaymentReportDetail[], filters: ReportFilters, finance: boolean,
): ReportResult {
    const supplier = filters.kind === "SUPPLIER_PAYMENTS";
    if (supplier && !finance) throw new Error("Supplier report access denied.");

    const rows: ReportRow[] = data
        .filter(item => withinDates(item.paidAt, filters) && (!filters.method || item.method === filters.method))
        .sort((a, b) => Date.parse(b.paidAt) - Date.parse(a.paidAt) || b.id - a.id)
        .map(item => {
            const target = supplier ? item.purchaseOrderId : item.invoiceId;
            if (target == null) throw new Error("Payment document is missing.");
            const cells: ReportRow["cells"] = {
                id: safeInt(item.id), document: safeInt(target), paidAt: localDate(item.paidAt),
                method: item.method,
            };
            if (finance) cells.amount = toMillimes(item.amount);
            return { id: String(item.id), cells };
        });
    return report(filters.kind, [
        integer("id", "Payment ID"), integer("document", supplier ? "Purchase order ID" : "Invoice ID"),
        text("paidAt", "Payment date"), text("method", "Method"),
        ...(finance ? [money("amount", "Amount")] : []),
    ], rows, "Recorded payments filtered by actual payment date, including payments for older documents. Payment references and personal data are omitted.");
}

export function buildFinancialReport(
    purchases: PurchaseReportDetail[], sales: SaleReportManagement[], invoices: InvoiceReportDetail[],
    filters: ReportFilters,
): ReportResult {
    // The explicit date filter is applied before grouping calendar months.
    const purchaseCohort = purchases.filter(item => isCommitted(item) && withinDates(item.confirmedAt, filters));
    const saleCohort = sales.filter(item => item.sale.status === "CONFIRMED" && withinDates(item.sale.confirmedAt, filters));
    const invoiceCohort = invoices.filter(item => withinDates(item.issuedAt, filters));
    const rows = monthsBetween(filters.from, filters.to).map(month => {
        const f = calculateFinance(purchaseCohort, saleCohort, invoiceCohort, {
            months: [month], startMonth: month, endMonth: month,
        });
        return {
            id: month, cells: {
                month, ht: f.invoicedHt, ttc: f.invoicedTtc, paid: f.customerPaid,
                outstanding: f.customerOutstanding, commitments: f.purchaseCommitments, profit: f.grossProfit,
            },
        };
    });
    return report("FINANCIAL", [
        text("month", "Month"), money("ht", "Invoiced HT"), money("ttc", "Invoiced TTC"),
        money("paid", "Customer paid"), money("outstanding", "Receivables"),
        money("commitments", "Purchase commitments TTC"), money("profit", "Gross profit"),
    ], rows, "Invoices issued and purchases/sales confirmed in the selected dates. Balances are current; commitments are not accounting expenses. Missing gross profit is left blank.");
}

/** Totals are unavailable if any row lacks a value in that column. */
export function columnTotal(rows: ReportRow[], column: ReportColumn): number | null {
    if (!column.total) return null;
    let sum = 0;
    for (const row of rows) {
        const cell = row.cells[column.key];
        if (typeof cell !== "number") return null;
        sum = addMoney(sum, cell);
    }
    return sum;
}

export function displayCell(value: string | number | null | undefined, column: ReportColumn): string {
    if (value == null) return "—";
    if (column.kind === "money" && typeof value === "number") return formatTnd(value);
    if (column.kind === "integer" && typeof value === "number") return value.toLocaleString("en-US");
    return String(value);
}
