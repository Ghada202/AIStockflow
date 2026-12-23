package com.stockflow.commercial.dto;

import jakarta.validation.constraints.*;

public record CustomerRequest(

        @NotBlank
        @Size(max = 50)
        String code,

        @NotBlank
        @Size(max = 150)
        String name,

        @Size(max = 50)
        String taxNumber,

        @Email
        @Size(max = 150)
        String email,

        @Size(max = 30)
        String phone,

        @Size(max = 255)
        String address

) {}