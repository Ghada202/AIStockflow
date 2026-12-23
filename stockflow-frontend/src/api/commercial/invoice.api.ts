import { api } from "../../lib/axios";

import type {
    EntityId,
    PageRequest,
    PageResponse,
    InvoiceResponse,
    InvoiceSearchRequest,
} from "../../types/commercial";

const BASE = "/invoices";

export type InvoiceSearchParams =
    InvoiceSearchRequest & Partial<PageRequest>;

export const invoiceApi = {
    async search(
        params?: InvoiceSearchParams
    ): Promise<PageResponse<InvoiceResponse>> {
        const { data } = await api.get<
            PageResponse<InvoiceResponse>
        >(BASE, { params });

        return data;
    },

    async getById(
        id: EntityId
    ): Promise<InvoiceResponse> {
        const { data } =
            await api.get<InvoiceResponse>(
                `${BASE}/${id}`
            );

        return data;
    },

    async getBySale(
        saleId: EntityId
    ): Promise<InvoiceResponse> {
        const { data } =
            await api.get<InvoiceResponse>(
                `${BASE}/sale/${saleId}`
            );

        return data;
    },

    async getPdf(
        id: EntityId
    ): Promise<Blob> {
        const { data } = await api.get<Blob>(
            `${BASE}/${id}/pdf`,
            {
                responseType: "blob",
                headers: {
                    Accept: "application/pdf, application/json",
                },
            }
        );

        return data;
    },

    async downloadPdf(
        id: EntityId
    ): Promise<void> {
        const blob = await invoiceApi.getPdf(id);

        const url = URL.createObjectURL(blob);

        const link = document.createElement("a");

        link.href = url;
        link.download = `facture-${id}.pdf`;

        document.body.appendChild(link);

        try {
            link.click();
        } finally {
            link.remove();

            window.setTimeout(() => {
                URL.revokeObjectURL(url);
            }, 1000);
        }
    },
};