-- Read-only check: run against the database actually used by your Spring Boot process.
SELECT table_name, column_name, data_type
FROM information_schema.columns
WHERE table_schema = 'public'
  AND ((table_name = 'warehouses' AND column_name IN ('id','name','code','active'))
    OR (table_name = 'products' AND column_name IN ('id','sku','name','active'))
    OR (table_name = 'warehouse_stocks' AND column_name IN ('warehouse_id','product_id','quantity','min_stock'))
    OR (table_name = 'sales_orders' AND column_name IN ('id','warehouse_id','status','confirmed_at'))
    OR (table_name = 'sales_order_items' AND column_name IN ('sales_order_id','product_id','quantity')))
ORDER BY table_name, column_name;
-- Expected: 19 rows. confirmed_at: timestamp with time zone.
SELECT id, code, name FROM public.warehouses WHERE active ORDER BY id;
SELECT warehouse_id, count(*) AS confirmed_orders
FROM public.sales_orders WHERE status = 'CONFIRMED' GROUP BY warehouse_id ORDER BY warehouse_id;
