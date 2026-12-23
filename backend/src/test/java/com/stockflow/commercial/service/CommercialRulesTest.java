package com.stockflow.commercial.service;
import com.stockflow.exception.BusinessException;
import com.stockflow.commercial.dto.SalesOrderItemRequest;
import org.junit.jupiter.api.Test;
import java.math.BigDecimal;
import java.util.List;
import static org.junit.jupiter.api.Assertions.*;

class CommercialRulesTest {
    @Test void duplicateProductsRejected() {
        assertThrows(BusinessException.class, () -> CommercialRules.unique(
                List.of(new SalesOrderItemRequest(1L, 2),new SalesOrderItemRequest(1L, 3)), SalesOrderItemRequest::productId));
    }
    @Test void acceptsExactOutstandingBalance() {
        assertDoesNotThrow(() -> CommercialRules.checkBalance(new BigDecimal("10"),new BigDecimal("4"),new BigDecimal("6")));
    }
    @Test void rejectsOverpaymentAndZero() {
        assertThrows(BusinessException.class, () -> CommercialRules.checkBalance(new BigDecimal("10"),new BigDecimal("4"),new BigDecimal("6.001")));
        assertThrows(BusinessException.class, () -> CommercialRules.checkBalance(new BigDecimal("10"),BigDecimal.ZERO,BigDecimal.ZERO));
    }
    @Test void escapesLikeWildcardsAndPreservesKey() {
        assertEquals("%a!%!_!!%", CommercialRules.keyword("A%_!"));
        assertEquals(" Key ", CommercialRules.key(" Key "));
    }
}
