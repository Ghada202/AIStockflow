-- Historical movements retain NULL warehouse and transfer associations.

ALTER TABLE stock_movements
    ADD COLUMN warehouse_id BIGINT REFERENCES warehouses(id);

ALTER TABLE stock_movements
    ADD COLUMN transfer_id BIGINT REFERENCES stock_transfers(id);

ALTER TABLE stock_movements
    ADD CONSTRAINT chk_movement_transfer
        CHECK (
            transfer_id IS NULL
                OR (
                warehouse_id IS NOT NULL
                    AND type IN ('IN', 'OUT')
                )
            );