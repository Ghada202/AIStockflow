package com.stockflow.commercial.dto;

import jakarta.validation.constraints.*;

public record CompanySettingsRequest(

        @NotBlank
        @Size(max = 200)
        String legalName,

        @NotBlank
        @Size(max = 50)
        String taxNumber,

        @NotBlank
        @Size(max = 255)
        String address,

        @Email
        @Size(max = 150)
        String email,

        @Size(max = 30)
        String phone,

        @NotNull
        @Pattern(regexp = "TND")
        String currency

) {}