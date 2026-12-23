import type { ISODateTime } from "./common.types";

export interface WarehouseMinStockRequest {
  minStock: number;
}

export interface WarehouseStockAdjustmentRequest {
  productId: number;
  targetQuantity: number;
  reason: string;
}

export interface WarehouseStockMovementRequest {
  productId: number;
  quantity: number;
  reason?: string | null;
}

export interface WarehouseStockRequest {
  warehouseId: number;
  productId: number;
  minStock: number;
}

export interface WarehouseStockResponse {
  id: number;
  warehouseId: number;
  warehouseCode: string;
  warehouseName: string;
  productId: number;
  productSku: string;
  productName: string;
  barcode: string | null;
  categoryName: string;
  quantity: number;
  minStock: number;
  purchasePrice: number;
  sellingPrice: number;
  stockValue: number;
  stockStatus: string;
  version: number;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

export interface WarehouseStockSummaryResponse {
  id: number;
  warehouseId: number;
  warehouseCode: string;
  warehouseName: string;
  productId: number;
  productSku: string;
  productName: string;
  barcode: string | null;
  categoryName: string;
  quantity: number;
  minStock: number;
  stockStatus: string;
}
