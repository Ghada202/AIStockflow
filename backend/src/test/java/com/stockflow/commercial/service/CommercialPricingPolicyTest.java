package com.stockflow.commercial.service;
import com.stockflow.entity.Product;
import com.stockflow.exception.BusinessException;
import org.junit.jupiter.api.Test;
import java.math.BigDecimal;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
class CommercialPricingPolicyTest {
    @Test void rejectsUnconfiguredTaxRatherThanGuessing() {
        assertThrows(BusinessException.class, () -> new CommercialPricingPolicy("").taxRate(mock(Product.class)));
    }
    @Test void usesServerPriceAndConfiguredRate() {
        Product product=mock(Product.class);when(product.getSellingPrice()).thenReturn(new BigDecimal("12.5"));
        var policy=new CommercialPricingPolicy("10");
        assertEquals(new BigDecimal("12.500"),policy.sellingPrice(product));
        assertEquals(new BigDecimal("10"),policy.taxRate(product));
        assertEquals(BigDecimal.ZERO,policy.discountRate(product));
        assertNull(policy.snapshotCost(product));
    }
}
