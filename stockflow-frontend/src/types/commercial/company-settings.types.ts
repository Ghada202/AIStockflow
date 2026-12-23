import type {
    EntityId,
    Currency,
} from "./common.types";

export interface CompanySettingsRequest {
    legalName: string;
    taxNumber: string;
    address: string;
    email?: string | null;
    phone?: string | null;
    currency: Currency;
}

export interface CompanySettingsResponse {
    id: EntityId;
    legalName: string;
    taxNumber: string;
    address: string;
    email: string | null;
    phone: string | null;
    currency: Currency;
}