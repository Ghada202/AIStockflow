package com.stockflow.commercial.dto;

import java.time.Instant;

public record CustomerResponse(
        Long id,
        String code,
        String name,
        String taxNumber,
        String email,
        String phone,
        String address,
        Boolean active,
        Instant createdAt,
        Instant updatedAt
) {}