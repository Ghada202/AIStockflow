import type {
    EntityId,
    ISODateTime,
} from "./common.types";

export interface CustomerRequest {
    code: string;
    name: string;
    taxNumber?: string | null;
    email?: string | null;
    phone?: string | null;
    address?: string | null;
}

export interface CustomerResponse {
    id: EntityId;
    code: string;
    name: string;
    taxNumber: string | null;
    email: string | null;
    phone: string | null;
    address: string | null;
    active: boolean;
    createdAt: ISODateTime;
    updatedAt: ISODateTime;
}

export interface CustomerSummaryResponse {
    id: EntityId;
    code: string;
    name: string;
    active: boolean;
}