import type { ISODateTime } from "./common.types";

export interface SupplierRequest {
  name: string;
  contactName?: string | null;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  taxNumber?: string | null;
}

export interface SupplierResponse {
  id: number;
  name: string;
  contactName: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  taxNumber: string | null;
  active: boolean;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}
