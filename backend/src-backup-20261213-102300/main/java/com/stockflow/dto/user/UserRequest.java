package org.example.stock.dto.user;

import jakarta.validation.constraints.*;
import org.example.stock.enums.RoleName;

public record UserRequest(

        @NotBlank(message = "Full name is required")
        @Size(max = 150)
        String fullName,

        @NotBlank(message = "Email is required")
        @Email(message = "Invalid email format")
        @Size(max = 255)
        String email,

        @NotBlank(message = "Password is required")
        @Size(min = 8, max = 72,
                message = "Password must contain 8 to 72 characters")
        String password,

        @NotNull(message = "Role is required")
        RoleName role

) {}