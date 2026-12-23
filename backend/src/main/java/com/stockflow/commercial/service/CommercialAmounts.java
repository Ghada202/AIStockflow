
package com.stockflow.commercial.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;

import com.stockflow.commercial.dto.LineAmounts;
import com.stockflow.commercial.dto.OrderAmounts;

public final class CommercialAmounts {

    private CommercialAmounts() {}

    private static BigDecimal money(BigDecimal n) {

        BigDecimal result =
                n.setScale(3, RoundingMode.HALF_UP);

        if (result.signum() < 0
                || result.precision() > 19) {
            throw new IllegalArgumentException(
                    "Invalid monetary amount"
            );
        }

        return result;
    }

    private static void rate(BigDecimal n) {

        if (n == null
                || n.signum() < 0
                || n.compareTo(
                BigDecimal.valueOf(100)) > 0
                || n.scale() > 4) {

            throw new IllegalArgumentException(
                    "Invalid rate"
            );
        }
    }

    public static LineAmounts line(
            int quantity,
            BigDecimal price,
            BigDecimal discount,
            BigDecimal tax
    ) {

        if (quantity <= 0
                || price == null
                || price.signum() < 0
                || price.scale() > 3) {

            throw new IllegalArgumentException(
                    "Invalid quantity or price"
            );
        }

        money(price);
        rate(discount);
        rate(tax);

        BigDecimal ht = money(
                price
                        .multiply(BigDecimal.valueOf(quantity))
                        .multiply(
                                BigDecimal.ONE.subtract(
                                        discount.movePointLeft(2)
                                )
                        )
        );

        BigDecimal vat = money(
                ht.multiply(tax.movePointLeft(2))
        );

        return new LineAmounts(
                ht,
                vat,
                money(ht.add(vat))
        );
    }

    public static OrderAmounts total(
            List<LineAmounts> lines
    ) {

        BigDecimal ht = BigDecimal.ZERO;
        BigDecimal tax = BigDecimal.ZERO;

        for (LineAmounts line : lines) {
            ht = ht.add(line.lineHt());
            tax = tax.add(line.lineTax());
        }

        return new OrderAmounts(
                money(ht),
                money(tax),
                money(ht.add(tax))
        );
    }
}
