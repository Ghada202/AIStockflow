
CREATE UNIQUE INDEX uq_users_email_lower
    ON users(LOWER(email));

CREATE INDEX idx_users_role
    ON users(role_id);

CREATE INDEX idx_products_category
    ON products(category_id);

CREATE INDEX idx_products_supplier
    ON products(supplier_id);

CREATE INDEX idx_products_name
    ON products(LOWER(name));

CREATE INDEX idx_movements_product_date
    ON stock_movements(product_id, created_at DESC);

CREATE INDEX idx_movements_user
    ON stock_movements(user_id);

CREATE INDEX idx_notifications_product
    ON notifications(product_id);

CREATE UNIQUE INDEX uq_active_notification
    ON notifications(product_id)
    WHERE resolved = FALSE;
