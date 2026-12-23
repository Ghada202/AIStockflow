package com.stockflow.dto.warehouse;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record WarehouseRequest(

        @NotBlank(message = "Warehouse code is required")
        @Size(max = 50, message = "Code must not exceed 50 characters")
        @Pattern(
                regexp = "^[A-Za-z0-9_-]+$",
                message = "Code contains invalid characters"
        )
        String code,

        @NotBlank(message = "Warehouse name is required")
        @Size(max = 150, message = "Name must not exceed 150 characters")
        String name,

        @Size(max = 1000)
        String address,

        @Size(max = 100)
        String city,

        @Size(max = 30)
        @Pattern(
                regexp = "^[0-9+() .-]*$",
                message = "Invalid phone number"
        )
        String phone,

        @Email(message = "Invalid email address")
        @Size(max = 255)
        String email

) {
}