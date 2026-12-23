import axios from "axios";
import { tokenStorage } from "./storage";

// ============================================
// AXIOS CONFIGURATION
// ============================================

export const api = axios.create({
    baseURL: (
        import.meta.env.VITE_API_URL ||
        "http://localhost:8080/api"
    ).replace(/\/+$/, ""),

    timeout: 15000,

    headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
    },
});

// ============================================
// REQUEST INTERCEPTOR
// ============================================

api.interceptors.request.use(
    (config) => {
        const token = tokenStorage.get();

        if (config.url === "/auth/login") {
            config.headers.delete("Authorization");
        } else if (token) {
            config.headers.set(
                "Authorization",
                `Bearer ${token}`
            );
        } else {
            config.headers.delete("Authorization");
        }

        return config;
    },

    (error) => Promise.reject(error)
);

// ============================================
// RESPONSE INTERCEPTOR
// ============================================

api.interceptors.response.use(
    (response) => response,

    (error) => {
        if (!axios.isAxiosError(error)) {
            return Promise.reject(error);
        }

        const status = error.response?.status;
        const url = error.config?.url;

        if (status === 401 && url !== "/auth/login") {
            const currentToken = tokenStorage.get();

            const sentAuthorization =
                error.config?.headers?.get(
                    "Authorization"
                );

            // Invalidate only the session that
            // originally sent the failed request.

            if (
                currentToken &&
                sentAuthorization ===
                `Bearer ${currentToken}`
            ) {
                tokenStorage.remove();

                window.dispatchEvent(
                    new Event("stockflow:unauthorized")
                );
            }
        }

        return Promise.reject(error);
    }
);

export default api;