package com.stockflow.commercial.dto;

public record CompanySettingsResponse(
        Long id,
        String legalName,
        String taxNumber,
        String address,
        String email,
        String phone,
        String currency
) {}