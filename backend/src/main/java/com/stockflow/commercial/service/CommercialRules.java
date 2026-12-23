package com.stockflow.commercial.service;

import com.stockflow.exception.BusinessException;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.*;
import java.util.function.Function;

final class CommercialRules {
    static final BigDecimal ZERO = new BigDecimal("0.000");
    private CommercialRules() {}

    static void require(boolean condition, String message) {
        if (!condition) throw new BusinessException(message);
    }

    static <T> Map<Long, T> unique(List<T> items, Function<T, Long> identifier) {
        require(items != null && !items.isEmpty() && items.size() <= 200, "Provide 1 to 200 lines");
        Map<Long, T> indexed = new LinkedHashMap<>();
        for (T item : items) {
            require(item != null, "Null line");
            Long id = identifier.apply(item);
            require(id != null && id > 0, "Invalid line identifier");
            require(indexed.putIfAbsent(id, item) == null, "Duplicate line identifier: " + id);
        }
        return indexed;
    }

    static String code(String value) {
        require(value != null && !value.isBlank(), "Code is required");
        String normalized = value.strip().toUpperCase(Locale.ROOT);
        require(normalized.length() <= 50, "Code too long");
        return normalized;
    }

    static String optional(String text) {
        return text == null || text.isBlank() ? null : text.strip();
    }

    static BigDecimal money(BigDecimal value) {
        require(value != null && value.signum() >= 0, "Invalid amount");
        BigDecimal result;
        try { result = value.setScale(3, RoundingMode.UNNECESSARY); }
        catch (ArithmeticException ex) { throw new BusinessException("Amount requires at most three decimal places"); }
        require(result.precision() <= 19, "Amount too large");
        return result;
    }

    static void checkBalance(BigDecimal total, BigDecimal paid, BigDecimal amount) {
        BigDecimal remaining = money(total).subtract(money(paid));
        BigDecimal normalized = money(amount);
        require(remaining.signum() >= 0, "Inconsistent payment balance");
        require(normalized.signum() > 0 && normalized.compareTo(remaining) <= 0, "Payment exceeds outstanding balance or is not positive");
    }

    static String key(String requestKey) {
        require(requestKey != null && !requestKey.isBlank() && requestKey.length() <= 100, "Invalid request key");
        return requestKey; // case sensitive and opaque
    }

    static int quantity(Integer value) {
        require(value != null && value > 0, "Quantity must be positive");
        return value;
    }

    static String keyword(String keyword) {
        return keyword == null || keyword.isBlank() ? null :
                "%" + keyword.strip().toLowerCase(Locale.ROOT).replace("!", "!!").replace("%", "!%").replace("_", "!_") + "%";
    }
}
