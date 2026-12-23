import type {
    CompanySettingsRequest,
    CompanySettingsResponse,
} from "../../../types/commercial";

export type CompanySettingsErrors = Partial<
    Record<keyof CompanySettingsRequest, string>
>;

export const EMPTY_COMPANY_SETTINGS:
    CompanySettingsRequest = {
    legalName: "",
    taxNumber: "",
    address: "",
    email: "",
    phone: "",
    currency: "TND",
};

export function toCompanySettingsRequest(
    settings: CompanySettingsResponse
): CompanySettingsRequest {
    return {
        legalName: settings.legalName,
        taxNumber: settings.taxNumber,
        address: settings.address,
        email: settings.email ?? "",
        phone: settings.phone ?? "",
        currency: "TND",
    };
}

export function normalizeCompanySettings(
    request: CompanySettingsRequest
): CompanySettingsRequest {
    return {
        legalName: request.legalName.trim(),
        taxNumber: request.taxNumber.trim(),
        address: request.address.trim(),
        email: request.email?.trim() || null,
        phone: request.phone?.trim() || null,
        currency: "TND",
    };
}

export function validateCompanySettings(
    request: CompanySettingsRequest
): CompanySettingsErrors {
    const errors: CompanySettingsErrors = {};

    if (!request.legalName.trim()) {
        errors.legalName =
            "Company legal name is required.";
    }

    if (!request.taxNumber.trim()) {
        errors.taxNumber =
            "Tax number is required.";
    }

    if (!request.address.trim()) {
        errors.address =
            "Company address is required.";
    }

    const email = request.email?.trim();

    if (
        email &&
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
        errors.email =
            "Enter a valid email address.";
    }

    if (request.currency !== "TND") {
        errors.currency =
            "Company currency must be TND.";
    }

    return errors;
}

export function hasCompanySettingsChanges(
    original: CompanySettingsRequest,
    current: CompanySettingsRequest
): boolean {
    return (
        JSON.stringify(
            normalizeCompanySettings(original)
        ) !==
        JSON.stringify(
            normalizeCompanySettings(current)
        )
    );
}