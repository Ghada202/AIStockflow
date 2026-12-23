const numberFormatter = new Intl.NumberFormat("fr-TN");

const currencyFormatter = new Intl.NumberFormat("fr-TN", {
    style: "currency",
    currency: "TND",
    minimumFractionDigits: 3,
    maximumFractionDigits: 3,
});

export function formatNumber(value: number): string {
    return numberFormatter.format(value);
}

export function formatCurrency(value: number): string {
    return currencyFormatter.format(value);
}

export function formatDate(value: string): string {
    return new Intl.DateTimeFormat("en-GB", {
        day: "2-digit",
        month: "short",
        timeZone: "Africa/Tunis",
    }).format(new Date(value));
}

export function formatDateTime(value: string): string {
    return new Intl.DateTimeFormat("en-GB", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "Africa/Tunis",
    }).format(new Date(value));
}