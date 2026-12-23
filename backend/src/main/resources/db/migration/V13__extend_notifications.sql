ALTER TABLE notifications
    ADD COLUMN scope VARCHAR(20)
        NOT NULL DEFAULT 'GLOBAL';

ALTER TABLE notifications
    ADD COLUMN warehouse_id BIGINT;

ALTER TABLE notifications
    ADD COLUMN transfer_id BIGINT;

-- Les notifications de transfert ne concernent
-- pas nécessairement un produit unique.

ALTER TABLE notifications
ALTER COLUMN product_id DROP NOT NULL;

ALTER TABLE notifications
    ADD CONSTRAINT fk_notifications_warehouse
        FOREIGN KEY (warehouse_id)
    REFERENCES warehouses(id)
    ON DELETE RESTRICT;

ALTER TABLE notifications
    ADD CONSTRAINT fk_notifications_transfer
        FOREIGN KEY (transfer_id)
    REFERENCES stock_transfers(id)
    ON DELETE RESTRICT;

-- Supprimer l'ancienne contrainte CHECK portant
-- uniquement sur le type de notification.

DO $$
DECLARE
    constraint_record RECORD;
BEGIN
    FOR constraint_record IN
SELECT c.conname
FROM pg_constraint c
         JOIN pg_attribute a
              ON a.attrelid = c.conrelid
WHERE c.conrelid = 'notifications'::regclass
          AND c.contype = 'c'
          AND a.attname = 'type'
          AND c.conkey = ARRAY[a.attnum]
    LOOP
        EXECUTE format(
            'ALTER TABLE notifications DROP CONSTRAINT %I',
            constraint_record.conname
        );
END LOOP;
END $$;

ALTER TABLE notifications
ALTER COLUMN type TYPE VARCHAR(50);

ALTER TABLE notifications
    ADD CONSTRAINT chk_notification_type_v5
        CHECK (
            type IN (
                     'LOW_STOCK',
                     'OUT_OF_STOCK',
                     'WAREHOUSE_LOW_STOCK',
                     'WAREHOUSE_OUT_OF_STOCK',
                     'TRANSFER_PENDING',
                     'TRANSFER_COMPLETED',
                     'TRANSFER_CANCELLED'
                )
            );

ALTER TABLE notifications
    ADD CONSTRAINT chk_notification_scope_v5
        CHECK (
            scope IN (
                      'GLOBAL',
                      'WAREHOUSE',
                      'TRANSFER'
                )
            );

-- Garantir la cohérence entre le type,
-- le périmètre et les associations.

ALTER TABLE notifications
    ADD CONSTRAINT chk_notification_target_v5
        CHECK (
            (
                scope = 'GLOBAL'
                    AND product_id IS NOT NULL
                    AND warehouse_id IS NULL
                    AND transfer_id IS NULL
                    AND type IN (
                                 'LOW_STOCK',
                                 'OUT_OF_STOCK'
                    )
                )
                OR
            (
                scope = 'WAREHOUSE'
                    AND product_id IS NOT NULL
                    AND warehouse_id IS NOT NULL
                    AND transfer_id IS NULL
                    AND type IN (
                                 'WAREHOUSE_LOW_STOCK',
                                 'WAREHOUSE_OUT_OF_STOCK'
                    )
                )
                OR
            (
                scope = 'TRANSFER'
                    AND product_id IS NULL
                    AND warehouse_id IS NULL
                    AND transfer_id IS NOT NULL
                    AND type IN (
                                 'TRANSFER_PENDING',
                                 'TRANSFER_COMPLETED',
                                 'TRANSFER_CANCELLED'
                    )
                )
            );