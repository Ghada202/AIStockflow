package com.stockflow.commercial.service;

import com.stockflow.entity.Product;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import java.math.BigDecimal;

/** No legal tax rate is assumed. Configure the rate only after validating applicable tax treatment. */
@Component
public class CommercialPricingPolicy {
    private final String configuredTaxRate;

    public CommercialPricingPolicy(@Value("${stockflow.commercial.sales-tax-rate:}") String configuredTaxRate) {
        this.configuredTaxRate = configuredTaxRate;
    }

    public BigDecimal sellingPrice(Product product) {
        return CommercialRules.money(product.getSellingPrice());
    }

    public BigDecimal taxRate(Product product) {
        CommercialRules.require(configuredTaxRate != null && !configuredTaxRate.isBlank(), "Configure a validated sales tax rate before creating sales");
        BigDecimal rate;
        try { rate = new BigDecimal(configuredTaxRate.strip()); }
        catch (NumberFormatException ex) { throw new com.stockflow.exception.BusinessException("Invalid configured sales tax rate"); }
        CommercialRules.require(rate.signum() >= 0 && rate.compareTo(BigDecimal.valueOf(100)) <= 0 && rate.scale() <= 4, "Invalid configured sales tax rate");
        return rate;
    }

    public BigDecimal discountRate(Product product) {
        return BigDecimal.ZERO; // no automatic sales discounts in existing DTO
    }

    /** Reference cost, not weighted-average/FIFO inventory valuation. Unknown cost stays null. */
    public BigDecimal snapshotCost(Product product) {
        return product.getPurchasePrice() == null ? null : CommercialRules.money(product.getPurchasePrice());
    }
}
