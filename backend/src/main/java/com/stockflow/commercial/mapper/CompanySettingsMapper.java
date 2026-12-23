package com.stockflow.commercial.mapper;

import com.stockflow.commercial.dto.CompanySettingsRequest;
import com.stockflow.commercial.dto.CompanySettingsResponse;
import com.stockflow.commercial.entity.CompanySettings;
import org.springframework.stereotype.Component;

@Component
public class CompanySettingsMapper {

    public CompanySettings toEntity(CompanySettingsRequest request) {
        CompanySettings settings = new CompanySettings();
        settings.setId(1L);
        updateEntity(settings, request);
        return settings;
    }

    public void updateEntity(CompanySettings settings, CompanySettingsRequest request) {
        if (!Long.valueOf(1L).equals(settings.getId())) throw new IllegalArgumentException("Settings id must be 1");
        if (!"TND".equals(request.currency())) throw new IllegalArgumentException("V6 supports TND only");
        settings.setLegalName(MappingSupport.required(request.legalName(), "legalName"));
        settings.setTaxNumber(MappingSupport.required(request.taxNumber(), "taxNumber"));
        settings.setAddress(MappingSupport.required(request.address(), "address"));
        settings.setEmail(MappingSupport.optional(request.email()));
        settings.setPhone(MappingSupport.optional(request.phone()));
        settings.setCurrency(request.currency());
    }

    public CompanySettingsResponse toResponse(CompanySettings settings) {
        return new CompanySettingsResponse(settings.getId(), settings.getLegalName(),
                settings.getTaxNumber(), settings.getAddress(), settings.getEmail(),
                settings.getPhone(), settings.getCurrency());
    }
}