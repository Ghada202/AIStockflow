INSERT INTO notifications (
    product_id,
    warehouse_id,
    scope,
    type,
    message,
    resolved,
    created_at
)
SELECT
    p.id,
    w.id,
    'WAREHOUSE',

    CASE
        WHEN ws.quantity = 0
            THEN 'WAREHOUSE_OUT_OF_STOCK'
        ELSE 'WAREHOUSE_LOW_STOCK'
        END,

    CASE
        WHEN ws.quantity = 0
            THEN CONCAT(
                'Product ',
                p.name,
                ' is out of stock in ',
                w.name
                 )
        ELSE CONCAT(
                'Low stock for ',
                p.name,
                ' in ',
                w.name,
                '. Quantity: ',
                ws.quantity,
                ', threshold: ',
                ws.min_stock
             )
        END,

    FALSE,
    NOW()

FROM warehouse_stocks ws

         JOIN products p
              ON p.id = ws.product_id

         JOIN warehouses w
              ON w.id = ws.warehouse_id

WHERE p.active = TRUE
  AND w.active = TRUE
  AND ws.quantity <= ws.min_stock

ON CONFLICT (product_id, warehouse_id)
WHERE resolved = FALSE
  AND scope = 'WAREHOUSE'
    DO NOTHING;


-- Initialiser les notifications
-- des transferts déjà en attente.

INSERT INTO notifications (
    transfer_id,
    scope,
    type,
    message,
    resolved,
    created_at
)
SELECT
    t.id,
    'TRANSFER',
    'TRANSFER_PENDING',
    CONCAT(
            'Stock transfer ',
            t.reference,
            ' is pending'
    ),
    FALSE,
    NOW()

FROM stock_transfers t

WHERE t.status = 'PENDING'

ON CONFLICT (transfer_id, type)
WHERE scope = 'TRANSFER'
    DO NOTHING;