
CREATE VIEW v_dashboard_stats AS
SELECT
    COUNT(*) AS total_products,

    COALESCE(SUM(quantity), 0)
             AS total_units,

    COALESCE(SUM(quantity * purchase_price), 0)
             AS total_stock_value,

    COUNT(*) FILTER (
        WHERE quantity > 0
            AND quantity <= min_stock
        ) AS low_stock_products,

    COUNT(*) FILTER (
        WHERE quantity = 0
        ) AS out_of_stock_products

FROM products
WHERE active = TRUE;
