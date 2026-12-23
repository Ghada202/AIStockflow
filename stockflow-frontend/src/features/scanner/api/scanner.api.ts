
import { api } from "../../../lib/axios";

import type {
    WarehouseStockSummaryResponse,
} from "../../../types";

import {
    normalizeBarcode,
    isValidBarcode,
    findExactBarcode,
} from "../utils/barcodeUtils";

export const scannerApi = {
    async findInWarehouse(
        warehouseId: number,
        rawBarcode: string
    ): Promise<WarehouseStockSummaryResponse | null> {
        const barcode = normalizeBarcode(rawBarcode);

        if (!isValidBarcode(barcode)) {
            throw new Error("Invalid barcode");
        }

        if (
            !Number.isSafeInteger(warehouseId) ||
            warehouseId <= 0
        ) {
            throw new Error("Select a valid warehouse");
        }

        const { data } = await api.get<
            WarehouseStockSummaryResponse[]
        >(
            `/warehouse-stocks/warehouse/${warehouseId}/summary`
        );

        return findExactBarcode(data, barcode) ?? null;
    },

    async getProductDistribution(productId: number) {
        const { data } = await api.get<
            WarehouseStockSummaryResponse[]
        >(
            `/warehouse-stocks/product/${productId}/summary`
        );

        return data;
    },
};