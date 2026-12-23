import type { Decimal } from "./common.types";

import type {
    SalesOrderItemResponse,
    SalesOrderResponse,
} from "./sales-order.types";

// ===============================
// MANAGEMENT ITEM RESPONSE
// ===============================

export interface SalesOrderItemManagementResponse {
    item: SalesOrderItemResponse;
    unitCost: Decimal;
    grossProfit: Decimal;
}

// ===============================
// MANAGEMENT ORDER RESPONSE
// ===============================

export interface SalesOrderManagementResponse {
    sale: SalesOrderResponse;
    financialItems: SalesOrderItemManagementResponse[];
    grossProfit: Decimal;
}