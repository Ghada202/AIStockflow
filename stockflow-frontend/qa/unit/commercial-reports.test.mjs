import assert from "node:assert/strict";
import { test } from "node:test";
import { registerHooks } from "node:module";
import { readFileSync } from "node:fs";

// The application uses Vite extensionless imports. Resolve local TS imports
// for this isolated Node >=22.15 test runner without modifying app sources.
registerHooks({
    resolve(specifier, context, nextResolve) {
        try { return nextResolve(specifier, context); }
        catch (error) {
            if (error.code === "ERR_MODULE_NOT_FOUND" && specifier.startsWith(".") && !/\.[cm]?[jt]sx?$/.test(specifier)) {
                return nextResolve(specifier + ".ts", context);
            }
            throw error;
        }
    },
});
const {
    localDate, withinDates, normalizeFilters, defaultReportFilters, monthsBetween,
} = await import("../../src/features/commercial-reports/utils/reportFilters.ts");
const {
    buildPurchaseReport, buildSalesReport, buildInvoiceReport, buildPaymentReport, buildFinancialReport, columnTotal,
} = await import("../../src/features/commercial-reports/utils/reportRows.ts");
const {
    createCsv, createXlsx, moneyDecimal, sanitizeCsvText,
} = await import("../../src/features/commercial-reports/utils/reportExport.ts");
const { PERMISSIONS: P, ROLES, hasPermission } = await import("../../src/config/permissions.ts");

const filter = (kind, extra = {}) => ({
    kind, from: "2026-11-15", to: "2026-12-15", keyword: "", warehouseId: "",
    partnerId: "", status: "", method: "", documentId: "", ...extra,
});
const purchase = (id, createdAt, confirmedAt, status = "CONFIRMED") => ({
    id, createdAt, confirmedAt, status, reference: "PO-" + id, warehouseId: 1, supplierId: 2,
    items: [{quantity: 5, receivedQuantity: 2, remainingQuantity: 3}],
    totalHt: 100, totalTax: 19, totalTtc: 119,
});
const sale = (id, createdAt, confirmedAt, status = "CONFIRMED") => ({
    id, createdAt, confirmedAt, status, reference: "SO-" + id, warehouseId: 1, customerId: 3,
    invoiceId: id, totalHt: 100, totalTax: 19, totalTtc: 119,
});
const invoice = (id, issuedAt) => ({
    id, issuedAt, invoiceNumber: "INV-" + id, salesOrderId: id, currency: "TND",
    totalHt: 100, totalTax: 19, totalTtc: 119, paidAmount: 50, remainingAmount: 69, paymentStatus: "PARTIALLY_PAID",
});

test("inclusive date limits use Africa/Tunis and reject invalid dates and IDs", () => {
    assert.equal(localDate("2026-11-14T23:30:00Z"), "2026-11-15");
    assert.ok(withinDates("2026-12-15T22:59:59Z", filter("PURCHASES")));
    assert.ok(!withinDates("2026-12-15T23:00:00Z", filter("PURCHASES")));
    assert.throws(() => normalizeFilters(filter("SALES", {from:"2026-02-30"})), /valid/);
    assert.throws(() => normalizeFilters(filter("SALES", {warehouseId:"0"})), /positive/);
    assert.throws(() => normalizeFilters(filter("SALES", {from:"2024-01-01"})), /366/);
    assert.equal(defaultReportFilters("SALES", new Date("2026-12-16T00:00:00Z")).from, "2026-12-01");
});

test("payment target ID is mutually exclusive with document-list filters", () => {
    assert.throws(() => normalizeFilters(filter("CUSTOMER_PAYMENTS", {documentId:"1", warehouseId:"2"})), /cannot be combined/);
    assert.equal(normalizeFilters(filter("CUSTOMER_PAYMENTS", {documentId:"19", method:"CASH"})).documentId, "19");
});

test("employee purchase rows contain only operational columns, even if raw amounts exist", () => {
    const result = buildPurchaseReport([purchase(1,"2026-11-20","2026-11-22")], filter("PURCHASES"), false);
    assert.equal(result.rows[0].cells.remaining, 3);
    assert.ok(!("ttc" in result.rows[0].cells));
    assert.ok(!result.columns.some(c => c.kind === "money"));
});

test("purchase report applies exact status and date filters and includes correct totals", () => {
    const result = buildPurchaseReport([
        purchase(1,"2026-11-20","2026-11-22"),
        purchase(2,"2026-11-14T00:00:00Z","2026-11-22"),
        purchase(3,"2026-11-20",null,"DRAFT"),
    ], filter("PURCHASES",{status:"CONFIRMED"}), true);
    assert.equal(result.rows.length, 1);
    assert.equal(result.rows[0].cells.ttc,119000);
    const col=result.columns.find(c=>c.key==="ttc");
    assert.equal(columnTotal(result.rows,col),119000);
});

test("sales reports protect gross profit and represent missing costs as null", () => {
    const a = sale(1,"2026-11-20","2026-11-22");
    const employee = buildSalesReport([a], null, filter("SALES"), false);
    assert.ok(!("profit" in employee.rows[0].cells));
    assert.ok(!("ttc" in employee.rows[0].cells));
    const manager = buildSalesReport([a], [{sale:a,grossProfit:null}], filter("SALES"), true);
    assert.equal(manager.rows[0].cells.profit,null);
    assert.equal(columnTotal(manager.rows, manager.columns.find(c=>c.key==="profit")),null);
});

test("invoice report filters status and validates authoritative balances", () => {
    const result=buildInvoiceReport([invoice(1,"2026-12-01")],filter("INVOICES"),true);
    assert.equal(result.rows[0].cells.remaining,69000);
    assert.equal(buildInvoiceReport([invoice(1,"2026-12-01")],filter("INVOICES",{status:"PAID"}),true).rows.length,0);
    assert.throws(()=>buildInvoiceReport([{...invoice(1,"2026-12-01"),remainingAmount:1}], filter("INVOICES"),true),/Inconsistent/);
});

test("payment report uses actual payment date and hides amounts for employee", () => {
    const rows=[
        {id:1,invoiceId:99,method:"CASH",paidAt:"2026-11-20",amount:"10.125"},
        {id:2,invoiceId:99,method:"CARD",paidAt:"2026-11-01",amount:20},
    ];
    const f=filter("CUSTOMER_PAYMENTS",{method:"CASH"});
    assert.equal(buildPaymentReport(rows,f,true).rows[0].cells.amount,10125);
    assert.ok(!("amount" in buildPaymentReport(rows,f,false).rows[0].cells));
    assert.throws(()=>buildPaymentReport([],filter("SUPPLIER_PAYMENTS"),false),/denied/);
});

test("financial report groups exact dates, not full months outside selected bounds", () => {
    const report=buildFinancialReport([
        purchase(1,"2026-10-01","2026-11-15"), purchase(2,"2026-11-01","2026-11-14"),
    ],[{sale:sale(1,"2026-10-01","2026-12-10"),grossProfit:"5.125"}],[
        invoice(1,"2026-11-14"),invoice(2,"2026-12-15"),invoice(3,"2026-12-16"),
    ],filter("FINANCIAL"));
    assert.deepEqual(monthsBetween("2026-11-15","2026-12-15"),["2026-11","2026-12"]);
    assert.equal(report.rows[0].cells.commitments,119000);
    assert.equal(report.rows[1].cells.ttc,119000);
    assert.equal(report.rows[1].cells.profit,5125);
    assert.equal(report.rows[0].cells.ttc,0);
});

const example = {
    kind:"SALES",columns:[{key:"reference",label:"Reference",kind:"text"},{key:"amount",label:"TND",kind:"money"}],
    rows:[{id:"1",cells:{reference:'=SUM(A1:A2), "test"',amount:-1234}},{id:"2",cells:{reference:"تونس",amount:null}}],
    description:"Example",loadedAt:"2026-12-16",
};

test("CSV protects spreadsheet formula text, quotes delimiters and preserves verified numeric negatives", () => {
    const csv=createCsv(example);
    assert.ok(csv.startsWith("\uFEFF"));
    assert.ok(csv.includes('"\'=SUM(A1:A2), ""test""",-1.234'));
    assert.ok(csv.includes('"تونس",'));
    assert.equal(sanitizeCsvText("  +1"),"'  +1");
    assert.equal(sanitizeCsvText("＝2+2"),"'＝2+2");
    assert.equal(moneyDecimal(300),"0.300");
});

test("XLSX is a real ZIP package; formula-like strings are inline strings and money is numeric", () => {
    const bytes=new Uint8Array(createXlsx(example));
    const view=new DataView(bytes.buffer);
    const decoder=new TextDecoder();
    let cursor=0;
    const files=new Map();
    while (view.getUint32(cursor,true)===0x04034b50) {
        const size=view.getUint32(cursor+18,true);
        const nameLen=view.getUint16(cursor+26,true);
        const extra=view.getUint16(cursor+28,true);
        const start=cursor+30+nameLen+extra;
        files.set(decoder.decode(bytes.slice(cursor+30,cursor+30+nameLen)),decoder.decode(bytes.slice(start,start+size)));
        cursor=start+size;
    }
    assert.equal(files.size,6);
    const sheet=files.get("xl/worksheets/sheet1.xml");
    assert.ok(sheet.includes('t="inlineStr"'));
    assert.ok(sheet.includes("=SUM(A1:A2)"));
    assert.ok(sheet.includes("<v>-1.234</v>"));
    assert.ok(!sheet.includes("<f>"));
    assert.ok(sheet.includes("تونس"));
    assert.ok(files.has("[Content_Types].xml"));
});

test("reports and export are available to all authorized roles; financial and supplier permissions remain restricted", () => {
    for (const role of Object.values(ROLES)) {
        assert.ok(hasPermission(role,P.COMMERCIAL_REPORT_VIEW));
        assert.ok(hasPermission(role,P.COMMERCIAL_REPORT_EXPORT));
    }
    assert.ok(!hasPermission(ROLES.EMPLOYEE,P.FINANCIAL_VIEW));
    assert.ok(!hasPermission(ROLES.EMPLOYEE,P.PURCHASE_PAYMENT_VIEW));
    assert.ok(hasPermission(ROLES.MANAGER,P.FINANCIAL_VIEW));
    assert.ok(!hasPermission(undefined,P.COMMERCIAL_REPORT_EXPORT));
});

test("report route is guarded and payment candidate discovery does not use document creation dates", () => {
    const router=readFileSync(new URL("../../src/app/router.tsx",import.meta.url),"utf8");
    const api=readFileSync(new URL("../../src/features/commercial-reports/api/commercialReports.api.ts",import.meta.url),"utf8");
    assert.match(router,/permissions=\{\[PERMISSIONS\.COMMERCIAL_REPORT_VIEW\]\}[^]*?path="commercial\/reports"/);
    assert.ok(api.includes('"/purchase-orders/summaries"'));
    assert.ok(api.includes('"/sales-orders/management"'));
    assert.ok(api.includes('if (!finance || !authority.canSupplierPayments)'));
    assert.ok(api.includes('withinDates(payment.paidAt, filters)'));
});
