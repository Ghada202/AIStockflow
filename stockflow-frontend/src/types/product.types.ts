import type { ISODateTime } from "./common.types";

export interface ProductRequest {
  sku: string;
  name: string;
  description?: string | null;
  purchasePrice: number;
  sellingPrice: number;
  minStock: number;
  categoryId: number;
  supplierId?: number | null;
  barcode?: string | null;
  imageUrl?: string | null;
}

export interface ProductResponse {
  id: number;
  sku: string;
  name: string;
  description: string | null;
  purchasePrice: number;
  sellingPrice: number;
  quantity: number;
  minStock: number;
  categoryId: number;
  categoryName: string;
  supplierId: number | null;
  supplierName: string | null;
  barcode: string | null;
  imageUrl: string | null;
  stockValue: number;
  stockStatus: string;
  active: boolean;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}
