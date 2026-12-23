package org.example.stock.dto.supplier;

import java.time.Instant;

public record SupplierResponse(

        Long id,
        String name,
        String contactName,
        String email,
        String phone,
        String address,
        String taxNumber,
        boolean active,
        Instant createdAt,
        Instant updatedAt

) {}