import axios from "axios";
import type { ApiError } from "../types";

export function getErrorMessage(error: unknown): string {
    if (axios.isAxiosError<ApiError>(error)) {
        if (!error.response) {
            return "Impossible de contacter le serveur.";
        }

        const data = error.response.data;

        if (data?.message) {
            return data.message;
        }

        switch (error.response.status) {
            case 400:
                return "Requête invalide.";
            case 401:
                return "Authentification requise.";
            case 403:
                return "Accès non autorisé.";
            case 404:
                return "Ressource introuvable.";
            case 409:
                return "Conflit avec les données existantes.";
            case 500:
                return "Erreur interne du serveur.";
            default:
                return "Une erreur est survenue.";
        }
    }

    if (error instanceof Error) {
        return error.message;
    }

    return "Une erreur inattendue est survenue.";
}

export function getValidationErrors(
    error: unknown
): Record<string, string> {
    if (axios.isAxiosError<ApiError>(error)) {
        return error.response?.data?.validationErrors ?? {};
    }

    return {};
}

export function getErrorStatus(
    error: unknown
): number | undefined {
    return axios.isAxiosError(error)
        ? error.response?.status
        : undefined;
}