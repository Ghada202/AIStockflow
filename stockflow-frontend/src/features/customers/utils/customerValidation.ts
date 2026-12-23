import type {
    CustomerRequest,
} from "../../../types/commercial";

export type CustomerFormErrors =
    Partial<Record<keyof CustomerRequest, string>>;

export const EMPTY_CUSTOMER: CustomerRequest = {
    code: "",
    name: "",
    taxNumber: "",
    email: "",
    phone: "",
    address: "",
};

export function validateCustomer(
    request: CustomerRequest
): CustomerFormErrors {
    const errors: CustomerFormErrors = {};

    if (!request.code.trim()) {
        errors.code = "Customer code is required.";
    }

    if (!request.name.trim()) {
        errors.name = "Customer name is required.";
    }

    if (
        request.email?.trim() &&
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
            request.email.trim()
        )
    ) {
        errors.email = "Enter a valid email address.";
    }

    return errors;
}

export function normalizeCustomer(
    request: CustomerRequest
): CustomerRequest {
    return {
        code: request.code.trim(),
        name: request.name.trim(),
        taxNumber: request.taxNumber?.trim() || null,
        email: request.email?.trim() || null,
        phone: request.phone?.trim() || null,
        address: request.address?.trim() || null,
    };
}