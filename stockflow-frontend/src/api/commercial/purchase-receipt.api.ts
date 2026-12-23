import { api } from "../../lib/axios";

import type {
    EntityId,
    PurchaseReceiptRequest,
    PurchaseReceiptResponse,
} from "../../types/commercial";

const PURCHASE_BASE = "/purchase-orders";
const RECEIPT_BASE = "/purchase-receipts";

export const purchaseReceiptApi = {
    async receive(
        purchaseId: EntityId,
        request: PurchaseReceiptRequest
    ): Promise<PurchaseReceiptResponse> {
        const { data } =
            await api.post<PurchaseReceiptResponse>(
                `${PURCHASE_BASE}/${purchaseId}/receipts`,
                request
            );

        return data;
    },

    async getByPurchase(
        purchaseId: EntityId
    ): Promise<PurchaseReceiptResponse[]> {
        const { data } =
            await api.get<PurchaseReceiptResponse[]>(
                `${PURCHASE_BASE}/${purchaseId}/receipts`
            );

        return data;
    },

    async getById(
        id: EntityId
    ): Promise<PurchaseReceiptResponse> {
        const { data } =
            await api.get<PurchaseReceiptResponse>(
                `${RECEIPT_BASE}/${id}`
            );

        return data;
    },
};