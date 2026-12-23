import { api } from "../../../lib/axios";

import type {
    LoginRequest,
    AuthResponse,
    UserResponse,
    ChangePasswordRequest,
} from "../../../types";

export const authApi = {
    async login(
        request: LoginRequest
    ): Promise<AuthResponse> {
        const { data } = await api.post<AuthResponse>(
            "/auth/login",
            request
        );

        return data;
    },

    async me(): Promise<UserResponse> {
        const { data } = await api.get<UserResponse>(
            "/users/me"
        );

        return data;
    },

    async changePassword(
        request: ChangePasswordRequest
    ): Promise<void> {
        await api.patch("/users/me/password", request);
    },
};