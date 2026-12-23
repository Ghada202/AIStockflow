package org.example.stock.dto.user;

import org.example.stock.enums.RoleName;
import java.time.Instant;

public record UserResponse(

        Long id,
        String fullName,
        String email,
        RoleName role,
        boolean active,
        Instant createdAt,
        Instant updatedAt

) {}