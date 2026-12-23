package com.stockflow.commercial.dto;

import com.stockflow.commercial.enums.PaymentMethod;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;

public record PurchasePaymentRequest(

        @NotBlank
        @Size(max = 100)
        String requestKey,

        @NotNull
        @DecimalMin(value = "0", inclusive = false)
        @Digits(integer = 16, fraction = 3)
        BigDecimal amount,

        @NotNull
        PaymentMethod method,

        @Size(max = 100)
        String reference

) {}