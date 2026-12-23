import type { ISODateTime, PaginationParams } from "./common.types";

export enum NotificationType {
  LOW_STOCK = "LOW_STOCK",
  OUT_OF_STOCK = "OUT_OF_STOCK",
  WAREHOUSE_LOW_STOCK = "WAREHOUSE_LOW_STOCK",
  WAREHOUSE_OUT_OF_STOCK = "WAREHOUSE_OUT_OF_STOCK",
  TRANSFER_PENDING = "TRANSFER_PENDING",
  TRANSFER_COMPLETED = "TRANSFER_COMPLETED",
  TRANSFER_CANCELLED = "TRANSFER_CANCELLED",
}

export enum NotificationScope {
  GLOBAL = "GLOBAL",
  WAREHOUSE = "WAREHOUSE",
  TRANSFER = "TRANSFER",
}

export interface NotificationResponse {
  id: number;
  productId: number | null;
  productName: string | null;
  productSku: string | null;
  type: NotificationType;
  message: string;
  resolved: boolean;
  createdAt: ISODateTime;
  resolvedAt: ISODateTime | null;
  scope: NotificationScope;
  warehouseId: number | null;
  warehouseCode: string | null;
  warehouseName: string | null;
  transferId: number | null;
  transferReference: string | null;
}

export interface NotificationStatsResponse {
  totalNotifications: number;
  unresolvedNotifications: number;
  resolvedNotifications: number;
  globalLowStock: number;
  globalOutOfStock: number;
  warehouseLowStock: number;
  warehouseOutOfStock: number;
  pendingTransferAlerts: number;
  completedTransferAlerts: number;
  cancelledTransferAlerts: number;
}

export interface NotificationFilters extends PaginationParams { scope?: NotificationScope; type?: NotificationType; resolved?: boolean; }
