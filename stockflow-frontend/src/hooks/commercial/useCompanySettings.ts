import {
    useQuery,
    useMutation,
    useQueryClient,
} from "@tanstack/react-query";

import {
    companySettingsApi,
} from "../../api/commercial";

import type {
    CompanySettingsRequest,
} from "../../types/commercial";

import { commercialKeys } from "./commercial.keys";

// ==========================================
// GET SETTINGS
// ==========================================

export function useCompanySettings(
    enabled = true
) {
    return useQuery({
        queryKey: commercialKeys.companySettings.all,
        queryFn: () => companySettingsApi.get(),
        enabled,
    });
}

// ==========================================
// UPDATE SETTINGS
// ==========================================

export function useUpdateCompanySettings() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (request: CompanySettingsRequest) =>
            companySettingsApi.update(request),

        onSuccess: async (data) => {
            queryClient.setQueryData(
                commercialKeys.companySettings.all,
                data
            );

            await queryClient.invalidateQueries({
                queryKey: commercialKeys.companySettings.all,
            });
        },
    });
}