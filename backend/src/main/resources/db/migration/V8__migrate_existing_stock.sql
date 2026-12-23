INSERT INTO warehouses(code, name, active, is_default)
VALUES ('WH-001', 'Main Warehouse', TRUE, TRUE);
INSERT INTO warehouse_stocks(warehouse_id, product_id, quantity, min_stock)
SELECT w.id, p.id, p.quantity, p.min_stock
FROM products p CROSS JOIN warehouses w WHERE w.code = 'WH-001';
DO $$ BEGIN
    IF EXISTS (SELECT 1 FROM products p LEFT JOIN warehouse_stocks ws ON ws.product_id=p.id GROUP BY p.id,p.quantity HAVING p.quantity <> COALESCE(SUM(ws.quantity),0)) THEN
        RAISE EXCEPTION 'Stock migration quantity mismatch';
    END IF;
END $$;