package com.stockflow.dto.auth;

import com.stockflow.enums.RoleName;

public record AuthResponse(

        String accessToken,
        String tokenType,
        Long userId,
        String fullName,
        String email,
        RoleName role

) {}
