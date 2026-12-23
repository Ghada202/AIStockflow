import { api } from "../../lib/axios";

import type {
    EntityId,
    InvoicePaymentRequest,
    InvoicePaymentResponse,
    PurchasePaymentRequest,
    PaymentResponse,
} from "../../types/commercial";

const INVOICE_BASE = "/invoices";
const PURCHASE_BASE = "/purchase-orders";
const PAYMENT_BASE = "/payments";

export const paymentApi = {
    // ==========================================
    // CUSTOMER PAYMENTS
    // ==========================================

    async payInvoice(
        invoiceId: EntityId,
        request: InvoicePaymentRequest
    ): Promise<InvoicePaymentResponse> {
        const { data } =
            await api.post<InvoicePaymentResponse>(
                `${INVOICE_BASE}/${invoiceId}/payments`,
                request
            );

        return data;
    },

    async getInvoicePayments(
        invoiceId: EntityId
    ): Promise<InvoicePaymentResponse[]> {
        const { data } =
            await api.get<InvoicePaymentResponse[]>(
                `${INVOICE_BASE}/${invoiceId}/payments`
            );

        return data;
    },

    async getInvoicePayment(
        id: EntityId
    ): Promise<InvoicePaymentResponse> {
        const { data } =
            await api.get<InvoicePaymentResponse>(
                `${PAYMENT_BASE}/${id}/invoice`
            );

        return data;
    },

    // ==========================================
    // SUPPLIER PAYMENTS
    // ==========================================

    async payPurchase(
        purchaseId: EntityId,
        request: PurchasePaymentRequest
    ): Promise<PaymentResponse> {
        const { data } =
            await api.post<PaymentResponse>(
                `${PURCHASE_BASE}/${purchaseId}/payments`,
                request
            );

        return data;
    },

    async getPurchasePayments(
        purchaseId: EntityId
    ): Promise<PaymentResponse[]> {
        const { data } =
            await api.get<PaymentResponse[]>(
                `${PURCHASE_BASE}/${purchaseId}/payments`
            );

        return data;
    },

    // ==========================================
    // MANAGEMENT PAYMENT DETAILS
    // ==========================================

    async getById(
        id: EntityId
    ): Promise<PaymentResponse> {
        const { data } =
            await api.get<PaymentResponse>(
                `${PAYMENT_BASE}/${id}`
            );

        return data;
    },
};