package org.example.stock.dto.supplier;

import jakarta.validation.constraints.*;

public record SupplierRequest(

        @NotBlank(message = "Supplier name is required")
        @Size(max = 150)
        String name,

        @Size(max = 150)
        String contactName,

        @Email(message = "Invalid email format")
        @Size(max = 255)
        String email,

        @Size(max = 30)
        String phone,

        String address,

        @Size(max = 50)
        String taxNumber

) {}