package com.stockflow.dto.user;

import com.stockflow.enums.RoleName;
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
