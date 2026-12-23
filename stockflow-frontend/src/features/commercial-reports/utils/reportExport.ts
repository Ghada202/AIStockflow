import type { ReportColumn, ReportFilters, ReportResult, ReportCell } from "./reportTypes";

/** Convert integer millimes to a decimal string without floating-point rounding. */
export function moneyDecimal(value: number): string {
    if (!Number.isSafeInteger(value)) throw new Error("Cannot export an unsafe monetary amount.");
    const absolute = Math.abs(value);
    return `${value < 0 ? "-" : ""}${Math.floor(absolute / 1000)}.${String(absolute % 1000).padStart(3, "0")}`;
}

function numericCell(value: ReportCell | undefined, column: ReportColumn): string | null {
    if (value == null) return null;
    if (column.kind === "text") return null;
    if (typeof value !== "number" || !Number.isSafeInteger(value)) throw new Error("Invalid report numeric cell.");
    return column.kind === "money" ? moneyDecimal(value) : String(value);
}

/**
 * Neutralize spreadsheet formula injection in text columns only. Genuine
 * negative numeric amounts remain numeric. CSV quoting alone is not enough.
 */
export function sanitizeCsvText(value: string): string {
    return /^[\s\u0000-\u001f\u007f\uFEFF]*[=+\-@＝＋－＠]/u.test(value) || /^[\t\r\n]/.test(value)
        ? "'" + value
        : value;
}

function quoteCsv(value: string): string {
    return '"' + value.replace(/"/g, '""') + '"';
}

export function createCsv(report: ReportResult): string {
    const header = report.columns.map(column => quoteCsv(sanitizeCsvText(column.label))).join(",");
    const lines = report.rows.map(row => report.columns.map(column => {
        const value = row.cells[column.key];
        if (value == null) return "";
        const numeric = numericCell(value, column);
        return numeric ?? quoteCsv(sanitizeCsvText(String(value)));
    }).join(","));
    return "\uFEFF" + [header, ...lines].join("\r\n") + "\r\n";
}

function xml(value: string): string {
    // XML 1.0 disallows most C0 controls and FFFE/FFFF.
    return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, "\uFFFD")
        .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}

function excelColumn(index: number): string {
    let value = index + 1;
    let name = "";
    while (value > 0) {
        value -= 1;
        name = String.fromCharCode(65 + value % 26) + name;
        value = Math.floor(value / 26);
    }
    return name;
}

function stringCell(ref: string, value: string, style = 0): string {
    // inlineStr, never a formula. String length cap is an Excel limit.
    if (value.length > 32767) throw new Error("Excel text cell exceeds 32,767 characters.");
    return `<c r="${ref}" t="inlineStr" s="${style}"><is><t xml:space="preserve">${xml(value)}</t></is></c>`;
}

function numericXml(ref: string, value: string, money: boolean): string {
    return `<c r="${ref}" s="${money ? 2 : 0}" t="n"><v>${value}</v></c>`;
}

const declaration = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const sheetNS = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";

function createWorksheet(report: ReportResult): string {
    const lastCell = `${excelColumn(report.columns.length - 1)}${report.rows.length + 1}`;
    const head = report.columns.map((c, index) => stringCell(`${excelColumn(index)}1`, c.label, 1)).join("");
    const rows = report.rows.map((row, i) => {
        const number = i + 2;
        const cells = report.columns.map((column, j) => {
            const ref = `${excelColumn(j)}${number}`;
            const value = row.cells[column.key];
            if (value == null) return `<c r="${ref}"/>`;
            const numeric = numericCell(value, column);
            // Excel stores only 15 significant digits. Preserve unusually long
            // IDs/amounts as literal text instead of corrupting precision.
            if (numeric !== null && typeof value === "number" && Math.abs(value) > 999_999_999_999_999) {
                return stringCell(ref, numeric);
            }
            return numeric === null ? stringCell(ref, String(value)) : numericXml(ref, numeric, column.kind === "money");
        }).join("");
        return `<row r="${number}">${cells}</row>`;
    }).join("");
    const widths = report.columns.map((c, i) => `<col min="${i+1}" max="${i+1}" width="${Math.max(14, Math.min(35, c.label.length + 5))}" customWidth="1"/>`).join("");
    return declaration + `<worksheet xmlns="${sheetNS}"><dimension ref="A1:${lastCell}"/><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${widths}</cols><sheetData><row r="1">${head}</row>${rows}</sheetData><autoFilter ref="A1:${lastCell}"/></worksheet>`;
}

const contentTypes = declaration + `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`;
const rootRels = declaration + `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`;
const workbook = declaration + `<workbook xmlns="${sheetNS}" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><bookViews><workbookView/></bookViews><sheets><sheet name="Commercial report" sheetId="1" r:id="rId1"/></sheets></workbook>`;
const workbookRels = declaration + `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`;
const styles = declaration + `<styleSheet xmlns="${sheetNS}"><numFmts count="1"><numFmt numFmtId="164" formatCode="#,##0.000;[Red]-#,##0.000"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><color rgb="FFFFFFFF"/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF2454A6"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;

const crcTable = new Uint32Array(256);
for (let i = 0; i < 256; i += 1) {
    let crc = i;
    for (let bit = 0; bit < 8; bit += 1) crc = (crc & 1) ? (0xedb88320 ^ (crc >>> 1)) : (crc >>> 1);
    crcTable[i] = crc >>> 0;
}

function crc32(bytes: Uint8Array): number {
    let crc = 0xffffffff;
    for (const byte of bytes) crc = ((crcTable[(crc ^ byte) & 0xff] ?? 0) ^ (crc >>> 8)) >>> 0;
    return (crc ^ 0xffffffff) >>> 0;
}

/** Small ZIP STORE writer for the six fixed OOXML package parts; no external library. */
function zipStore(parts: Array<{ name: string; content: string }>): ArrayBuffer {
    const encoder = new TextEncoder();
    const entries = parts.map(part => {
        const name = encoder.encode(part.name);
        const data = encoder.encode(part.content);
        return { name, data, crc: crc32(data), offset: 0 };
    });
    const localSize = entries.reduce((sum, e) => sum + 30 + e.name.length + e.data.length, 0);
    const centralSize = entries.reduce((sum, e) => sum + 46 + e.name.length, 0);
    const total = localSize + centralSize + 22;
    if (total > 100 * 1024 * 1024) throw new Error("Excel export exceeds 100 MB. Narrow the report.");
    const buffer = new ArrayBuffer(total);
    const bytes = new Uint8Array(buffer);
    const view = new DataView(buffer);
    let p = 0;
    const u16 = (n: number) => { view.setUint16(p, n, true); p += 2; };
    const u32 = (n: number) => { view.setUint32(p, n, true); p += 4; };
    const put = (data: Uint8Array) => { bytes.set(data, p); p += data.length; };

    for (const e of entries) {
        e.offset = p;
        u32(0x04034b50); u16(20); u16(0x0800); u16(0);
        u16(0); u16(33); u32(e.crc); u32(e.data.length); u32(e.data.length);
        u16(e.name.length); u16(0); put(e.name); put(e.data);
    }
    for (const e of entries) {
        u32(0x02014b50); u16(20); u16(20); u16(0x0800); u16(0);
        u16(0); u16(33); u32(e.crc); u32(e.data.length); u32(e.data.length);
        u16(e.name.length); u16(0); u16(0); u16(0); u16(0);
        u32(0); u32(e.offset); put(e.name);
    }
    u32(0x06054b50); u16(0); u16(0); u16(entries.length); u16(entries.length);
    u32(centralSize); u32(localSize); u16(0);
    if (p !== total) throw new Error("Excel package length mismatch.");
    return buffer;
}

/** Real Office Open XML .xlsx workbook, not CSV disguised as Excel. */
export function createXlsx(report: ReportResult): ArrayBuffer {
    if (report.columns.length === 0 || report.rows.length > 10000) throw new Error("Invalid report export size.");
    return zipStore([
        { name: "[Content_Types].xml", content: contentTypes },
        { name: "_rels/.rels", content: rootRels },
        { name: "xl/workbook.xml", content: workbook },
        { name: "xl/_rels/workbook.xml.rels", content: workbookRels },
        { name: "xl/styles.xml", content: styles },
        { name: "xl/worksheets/sheet1.xml", content: createWorksheet(report) },
    ]);
}

export function downloadReport(report: ReportResult, filters: ReportFilters, format: "csv" | "xlsx"): void {
    if (report.kind !== filters.kind) throw new Error("Report type does not match the selected filters.");
    const filename = `stockflow-${report.kind.toLowerCase().replace(/_/g, "-")}-${filters.from}-${filters.to}.${format}`;
    const blob = format === "csv"
        ? new Blob([createCsv(report)], { type: "text/csv;charset=utf-8" })
        : new Blob([createXlsx(report)], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    try {
        link.click();
    } finally {
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
}
