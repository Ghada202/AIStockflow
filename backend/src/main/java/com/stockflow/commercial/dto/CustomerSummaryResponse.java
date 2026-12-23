package com.stockflow.commercial.dto;

public record CustomerSummaryResponse(
        Long id,
        String code,
        String name,
        Boolean active
) {}