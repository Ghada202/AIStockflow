package com.stockflow.commercial.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;
import com.stockflow.entity.Product;
import java.math.BigDecimal;

@Entity
@Table(name = "sales_order_items")
@Getter
@Setter
@NoArgsConstructor
public class SalesOrderItem {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "sales_order_id", nullable = false)
    private SalesOrder salesOrder;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "product_id", nullable = false)
    private Product product;

    @Column(name = "product_name", nullable = false, length = 150)
    private String productName;

    @Column(name = "product_sku", nullable = false, length = 100)
    private String productSku;

    @Column(name = "quantity", nullable = false)
    private Integer quantity;

    @Column(name = "unit_price", nullable = false, precision = 19, scale = 3)
    private BigDecimal unitPrice;

    @Column(name = "discount_rate", nullable = false, precision = 7, scale = 4)
    private BigDecimal discountRate;

    @Column(name = "tax_rate", nullable = false, precision = 7, scale = 4)
    private BigDecimal taxRate;

    @Column(name = "line_ht", nullable = false, precision = 19, scale = 3)
    private BigDecimal lineHt;

    @Column(name = "line_tax", nullable = false, precision = 19, scale = 3)
    private BigDecimal lineTax;

    @Column(name = "line_ttc", nullable = false, precision = 19, scale = 3)
    private BigDecimal lineTtc;

    @Column(name = "unit_cost", nullable = true, precision = 19, scale = 3)
    private BigDecimal unitCost;
}
