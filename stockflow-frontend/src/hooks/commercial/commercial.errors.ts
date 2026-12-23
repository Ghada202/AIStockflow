import axios from "axios";

import type {
    CommercialErrorResponse,
} from "../../types/commercial";

export function getCommercialErrorStatus(
    error: unknown
): number | undefined {
    return axios.isAxiosError(error)
        ? error.response?.status
        : undefined;
}

export function getCommercialErrorMessage(
    error: unknown
): string {
    if (axios.isAxiosError<CommercialErrorResponse>(error)) {
        const data = error.response?.data;

        if (typeof data?.message === "string") {
            return data.message;
        }

        switch (error.response?.status) {
            case 400:
                return "Invalid request.";

            case 401:
                return "Authentication required.";

            case 403:
                return "Insufficient permissions.";

            case 404:
                return "Resource not found.";

            case 409:
                return "Business conflict. Refresh and try again.";
        }

        if (!error.response) {
            return "Unable to connect to the server.";
        }

        return error.message || "Request failed.";
    }

    if (error instanceof Error) {
        return error.message;
    }

    return "An unexpected error occurred.";
}

export function getCommercialFieldErrors(
    error: unknown
): Record<string, string> {
    if (axios.isAxiosError<CommercialErrorResponse>(error)) {
        const fields = error.response?.data?.fieldErrors;

        if (fields && typeof fields === "object") {
            return Object.fromEntries(
                Object.entries(fields).filter(
                    ([, value]) => typeof value === "string"
                )
            );
        }
    }

    return {};
}

export async function getCommercialErrorMessageAsync(
    error: unknown
): Promise<string> {
    if (axios.isAxiosError(error)) {
        const data = error.response?.data;

        if (data instanceof Blob) {
            try {
                const body = JSON.parse(await data.text());

                if (typeof body?.message === "string") {
                    return body.message;
                }
            } catch {
                // Fall back to the HTTP error message.
            }
        }
    }

    return getCommercialErrorMessage(error);
}