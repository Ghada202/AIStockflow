package com.stockflow.commercial.dto;

import jakarta.validation.constraints.*;

public record PageRequest(

        @Min(0)
        int page,

        @Min(1)
        @Max(100)
        int size

) {}