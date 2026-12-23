-- Remove the obsolete V4 uniqueness rule.

DROP INDEX IF EXISTS uq_active_notification;
CREATE UNIQUE INDEX uq_notification_global_unresolved ON notifications(product_id) WHERE resolved=FALSE AND scope='GLOBAL';
CREATE UNIQUE INDEX uq_notification_warehouse_unresolved ON notifications(product_id,warehouse_id) WHERE resolved=FALSE AND scope='WAREHOUSE';
CREATE UNIQUE INDEX uq_notification_transfer_event ON notifications(transfer_id,type) WHERE scope='TRANSFER';
CREATE INDEX idx_notifications_scope ON notifications(scope);
CREATE INDEX idx_notifications_type ON notifications(type);
CREATE INDEX idx_notifications_warehouse ON notifications(warehouse_id);
CREATE INDEX idx_notifications_transfer ON notifications(transfer_id);
CREATE INDEX idx_notifications_resolved_date ON notifications(resolved,created_at DESC);
