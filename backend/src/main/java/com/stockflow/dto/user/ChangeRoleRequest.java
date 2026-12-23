package com.stockflow.dto.user;

import com.stockflow.enums.RoleName;
import jakarta.validation.constraints.NotNull;

public record ChangeRoleRequest(
        @NotNull RoleName role
) {}