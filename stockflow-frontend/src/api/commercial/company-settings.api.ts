import { api } from "../../lib/axios";

import type {
    CompanySettingsRequest,
    CompanySettingsResponse,
} from "../../types/commercial";

const BASE = "/company-settings";

export const companySettingsApi = {
    async get(): Promise<CompanySettingsResponse> {
        const { data } =
            await api.get<CompanySettingsResponse>(BASE);

        return data;
    },

    async update(
        request: CompanySettingsRequest
    ): Promise<CompanySettingsResponse> {
        const { data } =
            await api.put<CompanySettingsResponse>(
                BASE,
                request
            );

        return data;
    },
};