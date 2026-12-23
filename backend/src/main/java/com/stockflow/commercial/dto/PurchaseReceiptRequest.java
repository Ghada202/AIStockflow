package com.stockflow.commercial.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.List;

public record PurchaseReceiptRequest(

        @NotBlank
        @Size(max = 100)
        String requestKey,

        @NotEmpty
        @Size(max = 200)
        List<@NotNull @Valid PurchaseReceiptItemRequest> items

) {}