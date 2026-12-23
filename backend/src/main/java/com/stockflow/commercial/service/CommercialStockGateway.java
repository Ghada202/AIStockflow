package com.stockflow.commercial.service;

import com.stockflow.service.WarehouseStockService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/**
 * Only integration point with V5 inventory. Never bypass this service with SQL updates.
 * Enable only after verifying REQUIRED propagation and rollback of V5 local/global stock and alerts.
 */
@Component
public class CommercialStockGateway {
    private final WarehouseStockService stock;
    private final boolean enabled;

    public CommercialStockGateway(WarehouseStockService stock,
                                  @Value("${stockflow.commercial.stock-posting-enabled:false}") boolean enabled) {
        this.stock = stock;
        this.enabled = enabled;
    }

    void requireEnabled() {
        CommercialRules.require(enabled, "Commercial stock posting disabled: validate V5 rollback before enabling");
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public void receive(Long warehouse, Long product, int quantity, String reference, Long actor) {
        requireEnabled();
        stock.entry(warehouse, product, quantity, "Purchase receipt " + reference, actor);
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public void sell(Long warehouse, Long product, int quantity, String reference, Long actor) {
        requireEnabled();
        stock.exit(warehouse, product, quantity, "Sales order " + reference, actor);
    }
}
