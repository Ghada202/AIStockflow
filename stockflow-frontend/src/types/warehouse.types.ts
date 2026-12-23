import type { ISODateTime } from "./common.types";

export interface WarehouseDashboardResponse {
  warehouseId: number;
  warehouseCode: string;
  warehouseName: string;
  totalProducts: number;
  totalUnits: number;
  totalStockValue: number;
  availableProducts: number;
  healthyProducts: number;
  lowStockProducts: number;
  outOfStockProducts: number;
  pendingTransfers: number;
  completedTransfers: number;
  cancelledTransfers: number;
  todayEntries: number;
  todayExits: number;
}

export interface WarehouseRequest {
  code: string;
  name: string;
  address?: string | null;
  city?: string | null;
  phone?: string | null;
  email?: string | null;
}

export interface WarehouseResponse {
  id: number;
  code: string;
  name: string;
  address: string | null;
  city: string | null;
  phone: string | null;
  email: string | null;
  active: boolean;
  defaultWarehouse: boolean;
  totalProducts: number;
  totalUnits: number;
  totalStockValue: number;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

export interface WarehouseSummaryResponse {
  id: number;
  code: string;
  name: string;
  city: string | null;
  active: boolean;
  defaultWarehouse: boolean;
}
