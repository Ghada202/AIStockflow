export interface InvoiceOption {
    id: number;
    name: string;
}

export interface InvoiceCustomerSnapshot {
    schemaVersion: number;
    code: string;
    name: string;
    taxNumber: string | null;
    address: string | null;
}

export interface InvoiceCompanySnapshot {
    schemaVersion: number;
    legalName: string;
    taxNumber: string;
    address: string;
    email: string | null;
    phone: string | null;
    currency: string;
}

function parseSnapshot(
    raw: string
): Record<string, unknown> | null {
    try {
        const value: unknown = JSON.parse(raw);

        if (
            typeof value !== "object" ||
            value === null ||
            Array.isArray(value)
        ) {
            return null;
        }

        const snapshot =
            value as Record<string, unknown>;

        return snapshot.schemaVersion === 1
            ? snapshot
            : null;

    } catch {
        return null;
    }
}

function optionalString(
    value: unknown
): string | null {
    return typeof value === "string"
        ? value
        : null;
}

export function parseCustomerSnapshot(
    raw: string
): InvoiceCustomerSnapshot | null {
    const data = parseSnapshot(raw);

    if (
        !data ||
        typeof data.code !== "string" ||
        typeof data.name !== "string"
    ) {
        return null;
    }

    return {
        schemaVersion: 1,
        code: data.code,
        name: data.name,
        taxNumber: optionalString(data.taxNumber),
        address: optionalString(data.address),
    };
}

export function parseCompanySnapshot(
    raw: string
): InvoiceCompanySnapshot | null {
    const data = parseSnapshot(raw);

    if (
        !data ||
        typeof data.legalName !== "string" ||
        typeof data.taxNumber !== "string" ||
        typeof data.address !== "string" ||
        data.currency !== "TND"
    ) {
        return null;
    }

    return {
        schemaVersion: 1,
        legalName: data.legalName,
        taxNumber: data.taxNumber,
        address: data.address,
        email: optionalString(data.email),
        phone: optionalString(data.phone),
        currency: data.currency,
    };
}

export function formatInvoiceMoney(
    amount: number
): string {
    if (!Number.isFinite(amount)) {
        return "—";
    }

    return new Intl.NumberFormat("fr-TN", {
        style: "currency",
        currency: "TND",
        minimumFractionDigits: 3,
        maximumFractionDigits: 3,
    }).format(amount);
}

export function formatInvoiceDate(
    value: string
): string {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "—";
    }

    return new Intl.DateTimeFormat("en-GB", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "Africa/Tunis",
    }).format(date);
}

export function getPaymentProgress(
    total: number,
    paid: number
): number {
    if (total === 0) {
        return 100;
    }

    if (
        !Number.isFinite(total) ||
        !Number.isFinite(paid) ||
        total < 0
    ) {
        return 0;
    }

    return Math.min(
        100,
        Math.max(0, (paid / total) * 100)
    );
}