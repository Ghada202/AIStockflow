import type { ISODateTime } from "./common.types";

export enum TransferStatus {
  PENDING = "PENDING",
  COMPLETED = "COMPLETED",
  CANCELLED = "CANCELLED",
}

export interface StockTransferItemRequest {
  productId: number;
  quantity: number;
}

export interface StockTransferItemResponse {
  id: number;
  productId: number;
  productSku: string;
  productName: string;
  barcode: string | null;
  quantity: number;
}

export interface StockTransferRequest {
  sourceWarehouseId: number;
  destinationWarehouseId: number;
  reason?: string | null;
  items: StockTransferItemRequest[];
}

export interface StockTransferResponse {
  id: number;
  reference: string;
  sourceWarehouseId: number;
  sourceWarehouseCode: string;
  sourceWarehouseName: string;
  destinationWarehouseId: number;
  destinationWarehouseCode: string;
  destinationWarehouseName: string;
  userId: number;
  userFullName: string;
  completedById: number | null;
  completedByFullName: string | null;
  status: TransferStatus;
  reason: string | null;
  items: StockTransferItemResponse[];
  totalProducts: number;
  totalQuantity: number;
  createdAt: ISODateTime;
  completedAt: ISODateTime | null;
  cancelledAt: ISODateTime | null;
}
