package com.stockflow.commercial.mapper;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Objects;
import java.util.function.Function;
import java.util.List;
import java.util.HashSet;
import com.stockflow.commercial.dto.LineAmounts;
import com.stockflow.commercial.dto.OrderAmounts;
import com.stockflow.commercial.service.CommercialAmounts;

/** Internal mapping invariants. Not a substitute for transactional business validation. */
final class MappingSupport {
    static final BigDecimal ZERO = new BigDecimal("0.000");
    private MappingSupport() {}

    static String required(String value, String field) {
        if (value == null || value.isBlank()) throw new IllegalArgumentException(field + " is required");
        return value.strip();
    }

    static String optional(String value) {
        return value == null || value.isBlank() ? null : value.strip();
    }

    static int positive(Integer value, String field) {
        if (value == null || value <= 0) throw new IllegalArgumentException(field + " must be positive");
        return value;
    }

    static void matches(Long requested, Long resolved, String field) {
        if (requested == null || !requested.equals(resolved)) {
            throw new IllegalArgumentException(field + " does not match the resolved entity");
        }
    }

    static <T> void belongsTo(T expected, T actual, Function<T, Long> id, String field) {
        Objects.requireNonNull(expected, field);
        Objects.requireNonNull(actual, field);
        if (expected == actual) return;
        Long expectedId = id.apply(expected);
        if (expectedId == null || !expectedId.equals(id.apply(actual))) {
            throw new IllegalArgumentException(field + " belongs to another document");
        }
    }

    static <T> List<T> distinct(List<T> items, Function<T, Long> key, String field) {
        List<T> copy = List.copyOf(items);
        HashSet<Long> keys = new HashSet<>();
        for (T item : copy) {
            Long k = Objects.requireNonNull(key.apply(item), field);
            if (!keys.add(k)) throw new IllegalArgumentException("Duplicate " + field);
        }
        return copy;
    }

    static BigDecimal money(BigDecimal value, String field) {
        Objects.requireNonNull(value, field);
        BigDecimal scaled;
        try {
            scaled = value.setScale(3, RoundingMode.UNNECESSARY);
        } catch (ArithmeticException ex) {
            throw new IllegalArgumentException("Invalid precision for " + field, ex);
        }
        if (scaled.signum() < 0 || scaled.precision() > 19) {
            throw new IllegalArgumentException("Invalid " + field);
        }
        return scaled;
    }

    static LineAmounts storedLine(BigDecimal ht, BigDecimal tax, BigDecimal ttc) {
        ht = money(ht, "line HT");
        tax = money(tax, "line tax");
        ttc = money(ttc, "line TTC");
        if (ht.add(tax).compareTo(ttc) != 0) throw new IllegalStateException("Inconsistent line amounts");
        return new LineAmounts(ht, tax, ttc);
    }

    static OrderAmounts checkedTotals(List<LineAmounts> lines, BigDecimal ht, BigDecimal tax, BigDecimal ttc) {
        OrderAmounts totals = CommercialAmounts.total(lines);
        if (totals.totalHt().compareTo(money(ht, "total HT")) != 0
                || totals.totalTax().compareTo(money(tax, "total tax")) != 0
                || totals.totalTtc().compareTo(money(ttc, "total TTC")) != 0) {
            throw new IllegalStateException("Stored totals do not match the complete document lines");
        }
        return totals;
    }
}
