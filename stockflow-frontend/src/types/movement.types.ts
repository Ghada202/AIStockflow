import type { ISODateTime } from "./common.types";

export enum MovementType {
  IN = "IN",
  OUT = "OUT",
  ADJUSTMENT = "ADJUSTMENT",
}

export interface StockMovementRequest {
  productId: number;
  type: MovementType;
  quantity: number;
  reason?: string | null;
  warehouseId?: number | null;
}

export interface StockMovementResponse {
  id: number;
  productId: number;
  productName: string;
  productSku: string;
  userId: number;
  userFullName: string;
  type: MovementType;
  quantity: number;
  previousQuantity: number;
  newQuantity: number;
  reason: string | null;
  createdAt: ISODateTime;
  warehouseId: number | null;
  warehouseCode: string | null;
  warehouseName: string | null;
  transferId: number | null;
  transferReference: string | null;
}
