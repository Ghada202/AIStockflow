export type EntityId = number;

export type Decimal = number;

export type ISODateTime = string;

export type Currency = "TND";

export interface PageRequest {
    page: number;
    size: number;
}

export interface PageResponse<T> {
    content: T[];
    number: number;
    size: number;
    totalElements: number;
    totalPages: number;
    first: boolean;
    last: boolean;
    empty: boolean;
}

export interface LineAmounts {
    lineHt: Decimal;
    lineTax: Decimal;
    lineTtc: Decimal;
}

export interface OrderAmounts {
    totalHt: Decimal;
    totalTax: Decimal;
    totalTtc: Decimal;
}

export interface CommercialErrorResponse {
    status: number;
    error: string;
    message: string;
    path: string;
    timestamp: ISODateTime;
    fieldErrors: Record<string, string>;
}