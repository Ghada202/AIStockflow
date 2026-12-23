package org.example.stock.dto.auth;

import org.example.stock.enums.RoleName;

public record AuthResponse(

        String accessToken,
        String tokenType,
        Long userId,
        String fullName,
        String email,
        RoleName role

) {}