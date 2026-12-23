CREATE VIEW v_warehouse_stock_details AS
SELECT ws.id, w.id AS warehouse_id, w.code AS warehouse_code, w.name AS warehouse_name,
       p.id AS product_id, p.sku AS product_sku, p.name AS product_name, p.barcode,
       c.name AS category_name, ws.quantity, ws.min_stock, p.purchase_price, p.selling_price,
       ws.quantity*p.purchase_price AS stock_value,
       CASE WHEN ws.quantity=0 THEN 'OUT_OF_STOCK' WHEN ws.quantity<=ws.min_stock THEN 'LOW_STOCK' ELSE 'IN_STOCK' END AS stock_status
FROM warehouse_stocks ws JOIN warehouses w ON w.id=ws.warehouse_id
                         JOIN products p ON p.id=ws.product_id JOIN categories c ON c.id=p.category_id
WHERE w.active AND p.active;
CREATE VIEW v_warehouse_dashboard AS
SELECT w.id AS warehouse_id,w.code AS warehouse_code,w.name AS warehouse_name,
       COUNT(d.product_id) AS total_products, COALESCE(SUM(d.quantity),0) AS total_units,
       COALESCE(SUM(d.stock_value),0) AS total_stock_value,
       COUNT(*) FILTER (WHERE d.quantity>0) AS available_products,
       COUNT(*) FILTER (WHERE d.quantity>d.min_stock) AS healthy_products,
       COUNT(*) FILTER (WHERE d.quantity>0 AND d.quantity<=d.min_stock) AS low_stock_products,
       COUNT(*) FILTER (WHERE d.quantity=0) AS out_of_stock_products
FROM warehouses w LEFT JOIN v_warehouse_stock_details d ON d.warehouse_id=w.id
WHERE w.active GROUP BY w.id,w.code,w.name;
CREATE VIEW v_product_global_stock AS
SELECT p.id AS product_id,p.sku,p.name,p.quantity AS global_quantity,
       COALESCE(SUM(ws.quantity),0) AS warehouse_quantity,
       p.quantity=COALESCE(SUM(ws.quantity),0) AS synchronized
FROM products p LEFT JOIN warehouse_stocks ws ON ws.product_id=p.id GROUP BY p.id,p.sku,p.name,p.quantity;
